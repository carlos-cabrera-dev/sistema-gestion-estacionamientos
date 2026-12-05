import { useEffect, useState, type FormEvent } from 'react'
import { api, money, dateTime } from './api'
import ReportsPanel from './ReportsPanel'
import './role.css'

type Props = { token: string; role: string; onAdmin: () => void; onLogout: () => void }
export default function OperationalPanel({ token, role, onAdmin, onLogout }: Props) {
  const roles = role.split(',')
  const canOperate = roles.some(r => ['ADMINISTRADOR', 'OPERADOR', 'CAJERO'].includes(r))
  const canReport = roles.some(r => ['ADMINISTRADOR', 'SUPERVISOR', 'GERENCIA'].includes(r))
  const [spaces, setSpaces] = useState<any[]>([])
  const [tariffs, setTariffs] = useState<any[]>([])
  const [plate, setPlate] = useState('')
  const [size, setSize] = useState('MEDIANO')
  const [issued, setIssued] = useState<any>(null)
  const [lookupBy, setLookupBy] = useState('ticket')
  const [search, setSearch] = useState('')
  const [quote, setQuote] = useState<any>(null)
  const [receipt, setReceipt] = useState<any>(null)
  const [method, setMethod] = useState('EFECTIVO')
  const [received, setReceived] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  async function load() {
    const [s, t] = await Promise.all([api('/spaces', token), api('/tariffs', token)])
    setSpaces(s.sort((a: any, b: any) => a.codigo.localeCompare(b.codigo, undefined, { numeric: true }))); setTariffs(t)
  }
  useEffect(() => {
    let alive = true
    const refresh = async () => {
      try {
        const [s, t] = await Promise.all([api('/spaces', token), api('/tariffs', token)])
        if (alive) { setSpaces(s.sort((a: any, b: any) => a.codigo.localeCompare(b.codigo, undefined, { numeric: true }))); setTariffs(t) }
      } catch (e) { if (alive) setError(e instanceof Error ? e.message : 'No se pudo actualizar el panel') }
    }
    void refresh()
    const timer = setInterval(() => void refresh(), 30000)
    return () => { alive = false; clearInterval(timer) }
  }, [token])
  async function run(work: () => Promise<void>, success: string) {
    if (busy) return
    setBusy(true); setError(''); setMessage('')
    try { await work(); setMessage(success) }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo completar la operación') }
    finally { setBusy(false) }
  }
  const available = spaces.filter(s => s.disponible && s.habilitado)
  const occupied = spaces.filter(s => Boolean(s.placa))
  const disabled = spaces.filter(s => !s.habilitado && !s.placa)
  const selectedSpace = available.find(s => s.tamano === size)
  const selectedTariff = tariffs.find(t => t.tamano === size)
  function entry(e: FormEvent) {
    e.preventDefault()
    void run(async () => {
      if (!selectedSpace || !selectedTariff) throw new Error('No hay plaza o tarifa disponible para este tamaño')
      const result = await api('/entries', token, { method: 'POST', body: JSON.stringify({ placa: plate, tipo_vehiculo: 'AUTOMOVIL', tamano: size, id_espacio: selectedSpace.id_espacio, id_tarifa: selectedTariff.id_tarifa }) })
      setIssued({ ...result, placa: plate.replace('-', ''), plaza: selectedSpace.codigo })
      setSearch(result.codigo_ticket); setLookupBy('ticket'); setPlate(''); setQuote(null); setReceipt(null)
      await load()
    }, 'Ingreso registrado')
  }
  function getQuote(e: FormEvent) {
    e.preventDefault(); setQuote(null); setReceipt(null)
    void run(async () => {
      const result = await api('/exits/quote', token, { method: 'POST', body: JSON.stringify(lookupBy === 'placa' ? { placa: search.trim() } : { ticket: search.trim() }) })
      setQuote(result); setReceived(''); setMethod('EFECTIVO')
    }, 'Importe calculado')
  }
  function closeEntry(e: FormEvent) {
    e.preventDefault()
    void run(async () => {
      const result = await api('/exits/close', token, { method: 'POST', body: JSON.stringify({ id_estadia: quote.id_estadia, medio_pago: method, monto_recibido: method === 'EFECTIVO' ? Number(received) : Number(quote.monto), monto_esperado: quote.monto }) })
      setReceipt(result); setQuote(null); setSearch(''); await load()
    }, 'Pago registrado y plaza liberada')
  }
  return <main>
    <header><div><span className="eyebrow">PARKING CONTROL</span><h1>Panel operativo</h1></div><div className="actions">{roles.includes('ADMINISTRADOR') && <button className="secondary" onClick={onAdmin}>Administración</button>}<button className="secondary" onClick={onLogout}>Cerrar sesión</button></div></header>
    {(error || message) && <p className={error ? 'status error' : 'status'} role={error ? 'alert' : 'status'}>{error || message}</p>}
    <section className="summary"><div><strong>{available.length}</strong><span>Disponibles</span></div><div><strong>{occupied.length}</strong><span>Ocupadas</span></div><div><strong>{disabled.length}</strong><span>Fuera de servicio</span></div></section>
    <section className="grid">
      <article className="card"><div className="card-heading"><h2>Disponibilidad</h2><button className="secondary" disabled={busy} onClick={() => void run(load, 'Disponibilidad actualizada')}>Actualizar</button></div><p>La placa identifica el vehículo que ocupa cada plaza.</p>
        <div className="spaces">{spaces.map(s => <div key={s.id_espacio} tabIndex={s.placa ? 0 : undefined} title={s.placa ? 'Placa: ' + s.placa : undefined} aria-label={s.codigo + (s.placa ? ', ocupada por ' + s.placa : s.disponible ? ', disponible' : ', fuera de servicio')} className={'space ' + (s.placa ? 'busy' : !s.habilitado ? 'disabled' : 'free')}><strong>{s.codigo}</strong><span>{s.tamano === 'GRANDE' ? 'Grande' : 'Mediano'}</span>{s.placa && <small>Placa: {s.placa}</small>}<span>{s.placa ? 'Ocupada' : !s.habilitado ? 'Fuera de servicio' : 'Disponible'}</span></div>)}</div>
      </article>
      {canOperate && <article className="card"><h2>Registrar ingreso</h2><p>Ingresa la placa y el tamaño. La plaza y la tarifa se seleccionan automáticamente.</p>
        <form onSubmit={entry}><label>Placa<input value={plate} disabled={busy} onChange={e => setPlate(e.target.value.toUpperCase())} placeholder="ABC-1234" pattern="[A-Z]{3}-?[0-9]{4}" maxLength={8} title="Tres letras y cuatro números, por ejemplo ABC-1234" required /></label><label>Tamaño del automóvil<select value={size} disabled={busy} onChange={e => setSize(e.target.value)}><option value="MEDIANO">Mediano</option><option value="GRANDE">Grande</option></select></label>
        <div className="ticket"><strong>{selectedSpace ? 'Próxima plaza disponible: ' + selectedSpace.codigo : 'No hay plazas disponibles para este tamaño'}</strong><br />{selectedTariff ? 'Tarifa: ' + money(selectedTariff.valor_base) + ' / ' + selectedTariff.fraccion_minutos + ' min' : 'Sin tarifa configurada'}</div><button disabled={busy || !selectedSpace || !selectedTariff}>Generar ticket</button></form>
        {issued && <div className="ticket issued-ticket" role="status"><strong>Ingreso confirmado</strong><p>Ticket: {issued.codigo_ticket}</p><p>Placa: {issued.placa} — Plaza: {issued.plaza}</p><p>Ingreso: {dateTime(issued.fecha_hora_ingreso)}</p></div>}
      </article>}
      {canOperate && <article className="card"><h2>Salida y cobro</h2><form onSubmit={getQuote}><label>Buscar por<select value={lookupBy} disabled={busy} onChange={e => { setLookupBy(e.target.value); setSearch(''); setQuote(null) }}><option value="ticket">Ticket</option><option value="placa">Placa</option></select></label><label>{lookupBy === 'placa' ? 'Placa del vehículo' : 'Ticket'}<input value={search} disabled={busy} pattern={lookupBy === 'placa' ? '[A-Z]{3}-?[0-9]{4}' : undefined} maxLength={lookupBy === 'placa' ? 8 : 40} title={lookupBy === 'placa' ? 'Tres letras y cuatro números, por ejemplo ABC-1234' : undefined} onChange={e => { setSearch(e.target.value.toUpperCase()); setQuote(null) }} required /></label><button className="secondary" disabled={busy}>Calcular importe</button></form>
      {quote && <form className="quote" onSubmit={closeEntry}><p>Ticket: {quote.codigo_ticket}</p><p>Ingreso: {dateTime(quote.fecha_hora_ingreso)}</p><p>Permanencia: {quote.minutos_permanencia} minutos</p><strong>{money(quote.monto)}</strong><label>Medio de pago<select value={method} disabled={busy} onChange={e => setMethod(e.target.value)}><option value="EFECTIVO">Efectivo</option><option value="TARJETA">Tarjeta</option><option value="TRANSFERENCIA">Transferencia</option></select></label>{method === 'EFECTIVO' && <><label>Monto recibido (USD)<input type="number" value={received} min={Number(quote.monto)} step="0.01" required disabled={busy} onChange={e => setReceived(e.target.value)} /></label><p>Cambio: {money(Math.max(0, Number(received) - Number(quote.monto)))}</p></>}<button disabled={busy}>Cerrar y registrar pago</button></form>}
      </article>}
      {canReport && <ReportsPanel token={token} />}
      {receipt && <article className="card receipt"><h2>Comprobante</h2><p>Ticket: {receipt.codigo_ticket}</p><p>Placa: {receipt.placa}</p><p>Pago: {dateTime(receipt.fecha_hora_salida)}</p><p>Medio: {receipt.medio_pago === 'EFECTIVO' ? 'Efectivo' : receipt.medio_pago === 'TARJETA' ? 'Tarjeta' : 'Transferencia'}</p><strong>Total pagado: {money(receipt.monto)}</strong>{receipt.medio_pago === 'EFECTIVO' && <p>Recibido: {money(receipt.monto_recibido)} — Cambio: {money(receipt.cambio)}</p>}</article>}
    </section>
  </main>
}
