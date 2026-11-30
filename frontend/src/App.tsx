import { useEffect, useRef, useState } from 'react'
import { Dashboard } from './parking/Dashboard'
import { EntryForm } from './parking/EntryForm'
import { isDemo } from './parking/service'
import { StayLookup } from './parking/StayLookup'
import { Ticket } from './parking/Ticket'

const links = [
  ['/', 'Panel operativo'],
  ['/ingreso', 'Registrar ingreso'],
  ['/salida', 'Registrar salida'],
  ['/consulta', 'Consultar estadías'],
] as const

function ApiHealth() {
  const [status, setStatus] = useState('Sin comprobar')
  const [checking, setChecking] = useState(false)

  async function checkApi() {
    setChecking(true)
    setStatus('Comprobando…')
    try {
      const response = await fetch('/api/health')
      if (!response.ok) throw new Error('API no disponible')
      const data: { status: string } = await response.json()
      setStatus(data.status === 'ok' ? 'API disponible' : 'Respuesta inesperada')
    } catch {
      setStatus('No se pudo conectar con la API')
    } finally {
      setChecking(false)
    }
  }

  return <footer className="health shell">
    <button className="button secondary" type="button" onClick={checkApi} disabled={checking}>Comprobar conexión con la API</button>
    <span role="status">{status}</span>
  </footer>
}

function ParkingView({ route }: { route: string }) {
  const [path, query] = route.split('?')
  const params = new URLSearchParams(query)

  switch (path) {
    case '/': return <Dashboard />
    case '/ingreso': return <EntryForm />
    case '/ticket': return <Ticket id={params.get('id') ?? ''} />
    case '/consulta': return <StayLookup initialTicket={params.get('ticket') ?? ''} />
    case '/salida': return <><h1>Registrar salida</h1><p className="notice">El módulo de salida aún no está disponible.</p></>
    default: return <><h1>Página no encontrada</h1><a href="#/">Volver al panel operativo</a></>
  }
}

export default function App() {
  const [route, setRoute] = useState(() => window.location.hash.slice(1) || '/')
  const main = useRef<HTMLElement>(null)
  const previousRoute = useRef(route)
  const path = route.split('?')[0]

  useEffect(() => {
    const syncRoute = () => setRoute(window.location.hash.slice(1) || '/')
    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [])

  useEffect(() => {
    if (previousRoute.current !== route) {
      main.current?.focus()
      previousRoute.current = route
    }
  }, [route])

  return <>
    <header className="site-header">
      <div className="shell header-inner">
        <a className="brand" href="#/">Parking Guayas</a>
        <nav aria-label="Operaciones">
          {links.map(([target, label]) => <a key={target} href={`#${target}`} aria-current={path === target ? 'page' : undefined}>{label}</a>)}
        </nav>
      </div>
    </header>
    <main className="shell main-content" ref={main} tabIndex={-1}>
      {isDemo && <p className="notice demo">Modo demostración · Los registros se guardan únicamente en esta pestaña.</p>}
      <ParkingView key={route} route={route} />
    </main>
    <ApiHealth />
  </>
}
