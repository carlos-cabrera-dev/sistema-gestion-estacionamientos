import { useState, type FormEvent } from 'react'
import { api, money, localDate, dateTime } from './api'

export default function ReportsPanel({ token }: { token: string }) {
  const [type, setType] = useState('revenue')
  const [start, setStart] = useState(localDate())
  const [end, setEnd] = useState(localDate())
  const [result, setResult] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault(); setError(''); setResult(null)
    if (start > end) { setError('La fecha final no puede ser anterior a la inicial'); return }
    setBusy(true)
    try { setResult({ ...await api(`/reports/${type}?desde=${start}&hasta=${end}`, token), type }) }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo obtener el reporte') }
    finally { setBusy(false) }
  }
  return <article className="card reports-card"><h2>Reportes</h2><p>Consulta de recaudación, uso de plazas y movimientos. Horario de Ecuador.</p>
    <form onSubmit={submit}><div className="report-filters"><label>Tipo de reporte<select value={type} disabled={busy} onChange={e => { setType(e.target.value); setResult(null) }}><option value="revenue">Recaudación</option><option value="occupancy">Ocupación</option><option value="movements">Movimientos</option></select></label><label>Desde<input type="date" value={start} disabled={busy} required onChange={e => { setStart(e.target.value); setResult(null) }} /></label><label>Hasta<input type="date" value={end} disabled={busy} min={start} required onChange={e => { setEnd(e.target.value); setResult(null) }} /></label><button disabled={busy}>{busy ? 'Consultando…' : 'Consultar'}</button></div></form>
    {error && <p className="status error" role="alert">{error}</p>}
    {result && <section aria-live="polite"><p className="report-period">Período: {result.desde} al {result.hasta}</p>
      {result.type === 'revenue' && <><div className="summary report-summary"><div><strong>{money(result.total_recaudado)}</strong><span>Total recaudado</span></div><div><strong>{result.cantidad_cobros}</strong><span>Cobros registrados</span></div></div>{!result.cantidad_cobros ? <p>No hay cobros en este período.</p> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Medio de pago</th><th>Cobros</th><th>Total</th></tr></thead><tbody>{result.por_medio.map((r: any) => <tr key={r.medio_pago}><td>{r.medio_pago === 'EFECTIVO' ? 'Efectivo' : r.medio_pago === 'TARJETA' ? 'Tarjeta' : 'Transferencia'}</td><td>{r.cantidad}</td><td>{money(r.total)}</td></tr>)}</tbody></table></div>}</>}
      {result.type === 'occupancy' && <><div className="summary report-summary"><div><strong>{result.espacios_ocupados} / {result.total_espacios}</strong><span>Plazas utilizadas en el período</span></div><div><strong>{result.porcentaje_ocupacion}%</strong><span>Plazas que tuvieron al menos una estadía</span></div></div><progress value={result.espacios_ocupados} max={result.total_espacios || 1} aria-label="Proporción de plazas utilizadas" /><h3>Disponibilidad actual</h3><div className="summary report-summary"><div><strong>{result.actual.disponibles}</strong><span>Disponibles ahora</span></div><div><strong>{result.actual.ocupadas}</strong><span>Ocupadas ahora</span></div><div><strong>{result.actual.fuera_servicio}</strong><span>Fuera de servicio</span></div></div><p>El uso del período y la disponibilidad actual son mediciones distintas.</p></>}
      {result.type === 'movements' && <><p><strong>{result.total}</strong> estadías con ingreso o salida en el período.</p>{!result.total ? <p>No hay movimientos en este período.</p> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Ticket</th><th>Placa</th><th>Plaza</th><th>Ingreso</th><th>Salida</th><th>Estado</th></tr></thead><tbody>{result.movimientos.map((r: any) => <tr key={r.ticket}><td>{r.ticket}</td><td>{r.placa}</td><td>{r.plaza}</td><td>{dateTime(r.ingreso)}</td><td>{dateTime(r.salida)}</td><td>{r.estado === 'ABIERTA' ? 'En curso' : r.estado === 'CERRADA' ? 'Finalizada' : 'Cancelada'}</td></tr>)}</tbody></table></div>}</>}
    </section>}
  </article>
}
