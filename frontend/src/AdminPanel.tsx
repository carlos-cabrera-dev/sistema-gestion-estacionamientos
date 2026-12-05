import { useEffect, useState, type FormEvent } from 'react'
import { api, money } from './api'

type Props = { token: string; onBack: () => void }
type Tariff = { id_tarifa: number; tamano: string; valor_base: string; fraccion_minutos: number }
export default function AdminPanel({ token, onBack }: Props) {
  const [spaces, setSpaces] = useState<any[]>([])
  const [tariffs, setTariffs] = useState<Tariff[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<Tariff | null>(null)
  const [price, setPrice] = useState('')
  const [minutes, setMinutes] = useState('15')
  async function load() {
    const [s, t, u] = await Promise.all([api('/spaces', token), api('/tariffs', token), api('/users', token)])
    setSpaces(s.sort((a: any, b: any) => a.codigo.localeCompare(b.codigo, undefined, { numeric: true })))
    setTariffs(t); setUsers(u)
  }
  useEffect(() => { void load().catch(e => setError(e.message)) }, [token])
  async function run(work: () => Promise<void>, success: string) {
    if (busy) return
    setBusy(true); setMessage(''); setError('')
    try { await work(); await load(); setMessage(success) }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar el cambio') }
    finally { setBusy(false) }
  }
  function edit(t: Tariff) { setEditing(t); setPrice(String(t.valor_base)); setMinutes(String(t.fraccion_minutos)); setError(''); setMessage('') }
  function save(event: FormEvent) {
    event.preventDefault()
    if (!editing) return
    void run(async () => {
      await api('/tariffs/' + editing.id_tarifa, token, { method: 'PATCH', body: JSON.stringify({ valor_base: Number(price), fraccion_minutos: Number(minutes), tolerancia_minutos: 0 }) })
      setEditing(null)
    }, 'Tarifa actualizada para los nuevos ingresos')
  }
  return <main>
    <header><div><span className="eyebrow">PARKING CONTROL</span><h1>Administración</h1></div><button className="secondary" onClick={onBack}>Volver al panel</button></header>
    {(error || message) && <p className={error ? 'status error' : 'status'} role={error ? 'alert' : 'status'}>{error || message}</p>}
    <section className="admin-layout">
      <article className="card tariff-card">
        <h2>Tarifas por tamaño</h2><p>Una tarifa actual para cada tamaño. Cada fracción iniciada genera un cobro.</p>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>Tamaño</th><th>Costo por fracción</th><th>Fracción</th><th>Acciones</th></tr></thead><tbody>
          {['MEDIANO', 'GRANDE'].map(size => { const t = tariffs.find(t => t.tamano === size); return <tr key={size}><td>{size === 'MEDIANO' ? 'Mediano' : 'Grande'}</td><td>{t ? money(t.valor_base) : 'Sin configurar'}</td><td>{t ? t.fraccion_minutos + ' min' : '—'}</td><td>{t && <button className="secondary" disabled={busy} onClick={() => edit(t)} aria-label={'Editar ' + size.toLowerCase()}>Editar</button>}</td></tr> })}
        </tbody></table></div>
        {editing && <form onSubmit={save} className="tariff-editor">
          <h3>Editar tarifa: {editing.tamano === 'MEDIANO' ? 'mediano' : 'grande'}</h3>
          <div className="form-row"><label>Costo por fracción (USD)<input type="number" min="0.01" max="999999.99" step="0.01" value={price} onChange={e => setPrice(e.target.value)} required /></label><label>Duración de la fracción (min)<input type="number" min="1" max="1440" step="1" value={minutes} onChange={e => setMinutes(e.target.value)} required /></label></div>
          <p>El cambio se aplica a nuevos ingresos. Los tickets existentes conservan su tarifa.</p>
          <div className="actions"><button disabled={busy}>Guardar tarifa</button><button type="button" className="secondary" disabled={busy} onClick={() => setEditing(null)}>Cancelar</button></div>
        </form>}
      </article>
      <article className="card"><h2>Plazas</h2><p>Las plazas ocupadas deben liberarse antes de deshabilitarlas.</p>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>Plaza</th><th>Tamaño</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{spaces.map(s => <tr key={s.id_espacio}><td><strong>{s.codigo}</strong></td><td>{s.tamano === 'GRANDE' ? 'Grande' : 'Mediano'}</td><td>{s.placa ? 'Ocupada' : !s.habilitado ? 'Fuera de servicio' : 'Disponible'}</td><td><button className="secondary" disabled={busy || Boolean(s.placa)} onClick={() => void run(async () => { await api('/spaces/' + s.id_espacio, token, { method: 'PATCH', body: JSON.stringify({ habilitado: !s.habilitado }) }) }, 'Plaza actualizada')}>{s.habilitado ? 'Deshabilitar' : 'Habilitar'}</button></td></tr>)}</tbody></table></div>
      </article>
      <article className="card"><h2>Usuarios y permisos</h2><p>Los usuarios inactivos o bloqueados no pueden acceder al sistema.</p>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>Usuario</th><th>Funciones</th><th>Estado</th></tr></thead><tbody>{users.map(u => <tr key={u.id_usuario}><td>{u.username}</td><td>{u.rol.split(',').map((r: string) => r === 'CAJERO' ? 'Caja' : r.charAt(0) + r.slice(1).toLowerCase()).join(', ')}</td><td><select aria-label={'Estado de ' + u.username} value={u.estado} disabled={busy} onChange={e => void run(async () => { await api('/users/' + u.id_usuario, token, { method: 'PATCH', body: JSON.stringify({ estado: e.target.value }) }) }, 'Estado del usuario actualizado')}><option value="ACTIVO">Activo</option><option value="BLOQUEADO">Bloqueado</option><option value="INACTIVO">Inactivo</option></select></td></tr>)}</tbody></table></div>
      </article>
    </section>
  </main>
}
