import { FormEvent, useEffect, useState } from 'react'
import AdminPanel from './AdminPanel'
import OperationalPanel from './OperationalPanel'

const loginApi = async (credentials: { username: string; password: string }) => { const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials) }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.detail || 'Credenciales inválidas'); return data }
const meApi = async (token: string) => { const response = await fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } }); if (!response.ok) throw new Error('No se pudo cargar el perfil'); return response.json() }

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('parking_token') || ''); const [role, setRole] = useState(localStorage.getItem('parking_role') || ''); const [credentials, setCredentials] = useState({ username: '', password: '' }); const [error, setError] = useState(''); const [admin, setAdmin] = useState(false)
  function signIn(event: FormEvent) { event.preventDefault(); setError(''); void loginApi(credentials).then(async data => { const profile = await meApi(data.access_token); const primaryRole = profile.rol; localStorage.setItem('parking_token', data.access_token); localStorage.setItem('parking_role', primaryRole); setRole(primaryRole); setToken(data.access_token) }).catch(e => setError(e instanceof Error ? e.message : 'No se pudo iniciar sesión')) }
  function logout() { localStorage.removeItem('parking_token'); localStorage.removeItem('parking_role'); setToken(''); setRole(''); setAdmin(false) }
  useEffect(() => {
    if (!token) return
    let active = true
    void meApi(token).then(profile => {
      if (active) { setRole(profile.rol); localStorage.setItem('parking_role', profile.rol) }
    }).catch(() => {
      if (active) { localStorage.removeItem('parking_token'); localStorage.removeItem('parking_role'); setToken(''); setRole(''); setAdmin(false) }
    })
    return () => { active = false }
  }, [token])
  if (!token) return <main className="auth"><section className="card"><span className="eyebrow">PARKING CONTROL</span><h1>Gestión de estacionamientos</h1><p>Inicie sesión para operar el estacionamiento.</p><form onSubmit={signIn}><label>Usuario<input value={credentials.username} onChange={e => setCredentials({ ...credentials, username: e.target.value })} required /></label><label>Contraseña<input type="password" value={credentials.password} onChange={e => setCredentials({ ...credentials, password: e.target.value })} required /></label><button>Iniciar sesión</button></form>{error && <p role="alert" className="status">{error}</p>}</section></main>
  return admin ? <AdminPanel token={token} onBack={() => setAdmin(false)} /> : <OperationalPanel token={token} role={role} onAdmin={() => setAdmin(true)} onLogout={logout} />
}
