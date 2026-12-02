import { useState, type SubmitEvent } from 'react'
import { ReglaNegocioError } from '../services/errores'
import { ESTADOS, type DatosEspacio, type Espacio, type EstadoEspacio } from '../types/espacio'
import TextField from './TextField'

const UBICACIONES = ['Nivel 1', 'Nivel 2']
const campo = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-200'
const etiqueta = 'mb-1.5 block text-sm font-medium text-slate-700'

type Props = {
  /** Sin plaza, el formulario registra una nueva. */
  espacio?: Espacio
  onGuardar: (datos: DatosEspacio) => Promise<void>
  onCancelar: () => void
}

export default function EspacioForm({ espacio, onGuardar, onCancelar }: Props) {
  const [datos, setDatos] = useState<DatosEspacio>({
    codigo: espacio?.codigo ?? '',
    ubicacion: espacio?.ubicacion ?? '',
    estado: espacio?.estado ?? 'Disponible',
    observacion: espacio?.observacion ?? '',
  })
  const [errores, setErrores] = useState<{ codigo?: string; ubicacion?: string }>({})
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  function cambiar(cambios: Partial<DatosEspacio>) {
    setDatos((actual) => ({ ...actual, ...cambios }))
    setErrores({})
    setError('')
  }

  async function guardar(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const nuevos = {
      codigo: datos.codigo.trim() ? undefined : 'Ingrese el código de la plaza.',
      ubicacion: datos.ubicacion ? undefined : 'Seleccione la ubicación.',
    }
    setErrores(nuevos)
    if (nuevos.codigo || nuevos.ubicacion) return
    setGuardando(true)
    try {
      await onGuardar({ ...datos, codigo: datos.codigo.trim().toUpperCase(), observacion: datos.observacion.trim() })
    } catch (e) {
      setError(e instanceof ReglaNegocioError ? e.message : 'No se pudo guardar. Intente nuevamente.')
      setGuardando(false)
    }
  }

  return (
    <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
      <form onSubmit={guardar} noValidate className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold">{espacio ? 'Editar plaza de estacionamiento' : 'Registrar plaza de estacionamiento'}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="codigo" label="Código de plaza" value={datos.codigo} error={errores.codigo} readOnly={Boolean(espacio)} onChange={(e) => cambiar({ codigo: e.target.value })} />
          <div>
            <label htmlFor="ubicacion" className={etiqueta}>Ubicación</label>
            <select id="ubicacion" className={campo} value={datos.ubicacion} aria-invalid={Boolean(errores.ubicacion)} onChange={(e) => cambiar({ ubicacion: e.target.value })}>
              <option value="">Seleccione…</option>
              {UBICACIONES.map((u) => <option key={u}>{u}</option>)}
            </select>
            {errores.ubicacion && <p className="mt-1.5 text-sm text-red-700">{errores.ubicacion}</p>}
          </div>
          <div>
            <label htmlFor="estado" className={etiqueta}>Estado actual</label>
            <select id="estado" className={campo} value={datos.estado} onChange={(e) => cambiar({ estado: e.target.value as EstadoEspacio })}>
              {Object.entries(ESTADOS).map(([valor, { etiqueta }]) => <option key={valor} value={valor}>{etiqueta}</option>)}
            </select>
          </div>
          <TextField id="observacion" label="Observación" value={datos.observacion} onChange={(e) => cambiar({ observacion: e.target.value })} />
        </div>
        <p className="mt-4 rounded-md bg-slate-100 p-3 text-sm text-slate-700">No habilitar una plaza asociada a una estadía activa.</p>
        {error && <p role="alert" className="mt-3 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="submit" disabled={guardando} className="px-5 text-sm font-semibold hover:bg-sky-900 disabled:opacity-60">
            {espacio ? 'Guardar cambios' : 'Registrar plaza'}
          </button>
          <button type="button" onClick={onCancelar} className="border border-solid border-slate-400 bg-white px-5 text-sm text-slate-800 hover:bg-slate-100">Cancelar</button>
        </div>
      </form>
      <aside className="rounded-xl bg-white p-5 shadow">
        <h3 className="mb-3 font-semibold">Estados permitidos</h3>
        {Object.entries(ESTADOS).map(([valor, { etiqueta, descripcion, color }]) => (
          <div key={valor} className="mb-3">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${color}`}>{etiqueta}</span>
            <p className="mt-1.5 text-sm text-slate-600">{descripcion}</p>
          </div>
        ))}
      </aside>
    </div>
  )
}
