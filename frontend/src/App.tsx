import { FormEvent, useEffect, useState } from 'react'

const api = async (path: string, options: RequestInit = {}, token = '') => {
  const response = await fetch(`/api${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) } })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.detail || 'No se pudo completar la operación')
  return data
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('parking_token') || '')
  const [login, setLogin] = useState({ username: '', password: '' }); const [message, setMessage] = useState('')
  const [spaces, setSpaces] = useState<any[]>([]); const [plate, setPlate] = useState(''); const [ticket, setTicket] = useState(''); const [report, setReport] = useState<any>(null)
  const authed = !!token
  const run = async (work: () => Promise<void>) => { try { setMessage('Procesando…'); await work(); setMessage('Operación completada') } catch (e) { setMessage(e instanceof Error ? e.message : 'Error inesperado') } }
  const loadSpaces = () => run(async () => setSpaces(await api('/spaces', {}, token)))
  useEffect(() => { if (authed) loadSpaces() }, [authed])
  function signIn(e: FormEvent) { e.preventDefault(); run(async () => { const result = await api('/auth/login', { method: 'POST', body: JSON.stringify(login) }); localStorage.setItem('parking_token', result.access_token); setToken(result.access_token) }) }
  function registerEntry(e: FormEvent) { e.preventDefault(); run(async () => { const first = spaces.find(s => s.disponible); if (!first) throw new Error('No hay plazas disponibles'); const result = await api('/entries', { method: 'POST', body: JSON.stringify({ placa: plate, tipo_vehiculo: 'AUTOMOVIL', tamano: first.tamano, id_espacio: first.id_espacio, id_tarifa: 1 }) }, token); setTicket(result.codigo_ticket); setPlate(''); await loadSpaces() }) }
  function closeEntry(e: FormEvent) { e.preventDefault(); run(async () => { await api('/exits/close', { method: 'POST', body: JSON.stringify({ ticket, medio_pago: 'EFECTIVO' }) }, token); setTicket(''); await loadSpaces() }) }
  function loadReport() { run(async () => setReport(await api(`/reports/revenue?desde=${new Date().toISOString().slice(0, 10)}&hasta=${new Date().toISOString().slice(0, 10)}`, {}, token))) }
  if (!authed) return <main className="auth"><section className="card"><span className="eyebrow">PARKING CONTROL</span><h1>Gestión de estacionamientos</h1><p>Inicia sesión para operar el estacionamiento.</p><form onSubmit={signIn}><label>Usuario<input value={login.username} onChange={e => setLogin({ ...login, username: e.target.value })} required /></label><label>Contraseña<input type="password" value={login.password} onChange={e => setLogin({ ...login, password: e.target.value })} required /></label><button>Iniciar sesión</button></form><p role="status">{message}</p></section></main>
  return <main><header><div><span className="eyebrow">PARKING CONTROL</span><h1>Panel operativo</h1></div><button className="secondary" onClick={() => { localStorage.removeItem('parking_token'); setToken('') }}>Cerrar sesión</button></header><p className="status" role="status">{message}</p><section className="grid"><article className="card"><h2>Disponibilidad</h2><button className="secondary" onClick={loadSpaces}>Actualizar</button><div className="spaces">{spaces.map(space => <div className={`space ${space.disponible ? 'free' : 'busy'}`} key={space.id_espacio}><strong>{space.codigo}</strong><span>{space.disponible ? 'Disponible' : 'Ocupada'}</span></div>)}</div></article><article className="card"><h2>Registrar ingreso</h2><form onSubmit={registerEntry}><label>Placa<input value={plate} onChange={e => setPlate(e.target.value.toUpperCase())} placeholder="ABC123" required /></label><button>Generar ticket</button></form>{ticket && <p className="ticket">Ticket activo: <strong>{ticket}</strong></p>}</article><article className="card"><h2>Registrar salida</h2><form onSubmit={closeEntry}><label>Ticket<input value={ticket} onChange={e => setTicket(e.target.value.toUpperCase())} placeholder="T-..." required /></label><button className="danger">Cerrar estadía y cobrar</button></form></article><article className="card"><h2>Recaudación del día</h2><button className="secondary" onClick={loadReport}>Consultar reporte</button>{report && <div className="metric"><strong>${Number(report.total_recaudado).toFixed(2)}</strong><span>{report.cantidad_cobros} cobros registrados</span></div>}</article></section></main>
}
