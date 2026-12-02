import { useEffect, useState, type ComponentType } from 'react'
import { ROLES, type Rol } from '../types/usuario'
import EspaciosPage from './EspaciosPage'
import TarifasPage from './TarifasPage'
import UsuariosPage from './UsuariosPage'

const SECCIONES: { ruta: string; titulo: string; Vista: ComponentType }[] = [
  { ruta: '/administracion', titulo: 'Gestión de Espacios', Vista: EspaciosPage },
  { ruta: '/administracion/tarifas', titulo: 'Gestión de Tarifas', Vista: TarifasPage },
  { ruta: '/administracion/usuarios', titulo: 'Gestión de Usuarios', Vista: UsuariosPage },
]

export default function AdminPage() {
  const [ruta, setRuta] = useState(window.location.pathname)
  // Solo para pruebas: cuando exista autenticación, el rol vendrá de la sesión.
  const [rol, setRol] = useState<Rol>('Administrador')

  useEffect(() => {
    const alVolver = () => setRuta(window.location.pathname)
    window.addEventListener('popstate', alVolver)
    return () => window.removeEventListener('popstate', alVolver)
  }, [])

  const actual = SECCIONES.find((s) => s.ruta === ruta) ?? SECCIONES[0]

  // Se cambia de pestaña sin recargar para conservar los datos de prueba.
  function ir(destino: string) {
    window.history.pushState(null, '', destino)
    setRuta(destino)
  }

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between gap-3 bg-slate-900 px-4 py-3 text-white">
        <span className="font-semibold">GESTIÓN DE ESTACIONAMIENTO</span>
        <span className="text-sm">{rol}</span>
      </header>
      <main className="mx-auto my-0 w-full max-w-6xl rounded-none bg-transparent px-4 py-6 shadow-none">
        <h1 className="mb-3 text-2xl font-bold">Panel de Administración</h1>
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <span>Modo de prueba: datos en memoria, sin backend. Se pierden al recargar.</span>
          <label className="flex items-center gap-2">
            Ver como:
            <select className="rounded border border-amber-300 bg-white px-2 py-1" value={rol} onChange={(e) => setRol(e.target.value as Rol)}>
              {ROLES.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
        </div>
        {rol !== 'Administrador' ? (
          <p role="alert" className="rounded-xl bg-white p-6 text-center shadow">Acceso denegado: esta sección es solo para el Administrador.</p>
        ) : (
          <>
            <nav className="mb-4 flex flex-wrap gap-1 border-b border-slate-300">
              {SECCIONES.map((s) => (
                <button key={s.ruta} type="button" aria-current={s === actual ? 'page' : undefined} onClick={() => ir(s.ruta)}
                  className={`rounded-none border-b-2 border-solid bg-transparent px-3 py-2 text-sm ${s === actual ? 'border-sky-800 font-semibold text-sky-900' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>
                  {s.titulo}
                </button>
              ))}
            </nav>
            <actual.Vista />
          </>
        )}
      </main>
    </div>
  )
}
