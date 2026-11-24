import { useState } from 'react'

export default function App() {
  const [status, setStatus] = useState('Sin comprobar')
  async function checkApi() {
    setStatus('Comprobando…')
    try {
      const response = await fetch('/api/health')
      if (!response.ok) throw new Error('API no disponible')
      const data: { status: string } = await response.json()
      setStatus(data.status === 'ok' ? 'API disponible' : 'Respuesta inesperada')
    } catch { setStatus('No se pudo conectar con la API') }
  }
  return <main><h1>Gestión de estacionamientos</h1><p>Entorno inicial de desarrollo del Grupo 7.</p><button onClick={checkApi}>Comprobar conexión con la API</button><p role="status">{status}</p></main>
}
