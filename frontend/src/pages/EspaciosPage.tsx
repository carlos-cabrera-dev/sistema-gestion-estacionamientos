import { useEffect, useState } from 'react'
import EspacioForm from '../components/EspacioForm'
import { espaciosService } from '../services/espaciosService'
import { ESTADOS, type DatosEspacio, type Espacio, type EstadoEspacio } from '../types/espacio'

const POR_PAGINA = 5
const control = 'rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900'
const secundario = 'whitespace-nowrap border border-solid border-slate-300 bg-white px-2 py-1.5 sm:px-3 text-sm text-slate-800 hover:bg-slate-100 disabled:cursor-default disabled:opacity-40'

export default function EspaciosPage() {
  const [espacios, setEspacios] = useState<Espacio[]>([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<EstadoEspacio | ''>('')
  const [pagina, setPagina] = useState(1)
  // null: listado; 'nuevo': registro; Espacio: edición
  const [formulario, setFormulario] = useState<Espacio | 'nuevo' | null>(null)

  async function cargar() {
    try {
      setEspacios(await espaciosService.listar())
      setErrorCarga('')
    } catch {
      setErrorCarga('No se pudieron consultar las plazas.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { void cargar() }, [])

  const texto = busqueda.trim().toLowerCase()
  const filtrados = espacios.filter((e) => (!filtro || e.estado === filtro) && `${e.codigo} ${e.ubicacion}`.toLowerCase().includes(texto))
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const actual = Math.min(pagina, totalPaginas)
  const visibles = filtrados.slice((actual - 1) * POR_PAGINA, actual * POR_PAGINA)

  async function guardar(datos: DatosEspacio) {
    if (formulario === 'nuevo') await espaciosService.crear(datos)
    else if (formulario) await espaciosService.actualizar(formulario.idEspacio, datos)
    await cargar()
    setMensaje(`Plaza ${datos.codigo} guardada.`)
    setFormulario(null)
  }

  function abrir(destino: Espacio | 'nuevo') {
    setMensaje('')
    setFormulario(destino)
  }

  return (
    <>
        <p role="status" className="mb-3 rounded-md bg-green-50 p-3 text-sm text-green-800 empty:hidden">{mensaje}</p>

        {formulario ? (
          <EspacioForm espacio={formulario === 'nuevo' ? undefined : formulario} onGuardar={guardar} onCancelar={() => setFormulario(null)} />
        ) : (
          <section className="rounded-xl bg-white p-4 shadow">
            <div className="mb-4 grid grid-cols-3 gap-2 text-center">
              {(Object.keys(ESTADOS) as EstadoEspacio[]).map((estado) => (
                <div key={estado} className={`rounded-lg p-2 text-xs sm:text-sm ${ESTADOS[estado].color}`}>
                  <strong className="block text-xl">{espacios.filter((e) => e.estado === estado).length}</strong>
                  {ESTADOS[estado].etiqueta}
                </div>
              ))}
            </div>
            <div className="mb-3 flex flex-wrap gap-2">
              <input aria-label="Buscar plaza" placeholder="Buscar por código o ubicación" className={`${control} min-w-0 flex-1`} value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setPagina(1) }} />
              <select aria-label="Filtrar por estado" className={control} value={filtro} onChange={(e) => { setFiltro(e.target.value as EstadoEspacio | ''); setPagina(1) }}>
                <option value="">Todos los estados</option>
                {Object.entries(ESTADOS).map(([valor, { etiqueta }]) => <option key={valor} value={valor}>{etiqueta}</option>)}
              </select>
              <button type="button" onClick={() => abrir('nuevo')} className="py-2 text-sm font-semibold hover:bg-sky-900">Nueva plaza</button>
            </div>

            {errorCarga && <p role="alert" className="py-3 text-sm text-red-700">{errorCarga}</p>}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100">
                  <tr>{['N° de Plaza', 'Ubicación', 'Estado', 'Acciones'].map((t) => <th key={t} className="px-2 py-2.5 sm:px-3">{t}</th>)}</tr>
                </thead>
                <tbody>
                  {visibles.map((e) => (
                    <tr key={e.idEspacio} className="border-b border-slate-100 even:bg-slate-50">
                      <td className="px-2 py-3 font-medium sm:px-3">{e.codigo}</td>
                      <td className="px-2 sm:px-3">{e.ubicacion}</td>
                      <td className="px-2 sm:px-3"><span className={`inline-block rounded-full px-2 py-1 text-xs font-semibold ${ESTADOS[e.estado].color}`}>{ESTADOS[e.estado].etiqueta}</span></td>
                      <td className="px-2 sm:px-3"><button type="button" aria-label={`Editar plaza ${e.codigo}`} onClick={() => abrir(e)} className={secundario}>✎<span className="hidden sm:inline"> Editar</span></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!errorCarga && visibles.length === 0 && <p className="py-4 text-center text-sm text-slate-600">{cargando ? 'Cargando…' : 'No hay plazas que mostrar.'}</p>}

            <div className="mt-3 flex items-center gap-3 text-sm">
              <button type="button" className={secundario} disabled={actual === 1} onClick={() => setPagina(actual - 1)} aria-label="Página anterior">‹</button>
              <span>Página {actual} de {totalPaginas}</span>
              <button type="button" className={secundario} disabled={actual === totalPaginas} onClick={() => setPagina(actual + 1)} aria-label="Página siguiente">›</button>
            </div>
          </section>
        )}
    </>
  )
}
