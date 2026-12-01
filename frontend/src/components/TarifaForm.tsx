import { useState, type SubmitEvent } from 'react'
import { ReglaNegocioError } from '../services/errores'
import { CATEGORIAS, UNIDADES, type DatosTarifa, type Tarifa } from '../types/tarifa'
import SelectField from './SelectField'
import TextField from './TextField'
import { primario, secundario, tarjeta } from './ui'

type Props = {
  tarifa?: Tarifa
  onGuardar: (datos: DatosTarifa) => Promise<void>
  onCancelar: () => void
}

type Campo = 'categoria' | 'valor' | 'fraccion' | 'tolerancia' | 'vigenciaInicio' | 'vigenciaFin'

export default function TarifaForm({ tarifa, onGuardar, onCancelar }: Props) {
  const [f, setF] = useState({
    categoria: tarifa?.categoria ?? '',
    valor: tarifa ? tarifa.valor.toFixed(2).replace('.', ',') : '',
    unidad: tarifa?.unidad ?? 'minutos',
    fraccion: tarifa ? String(tarifa.fraccion) : '',
    tolerancia: tarifa ? String(tarifa.toleranciaMinutos) : '',
    vigenciaInicio: tarifa?.vigenciaInicio ?? '',
    vigenciaFin: tarifa?.vigenciaFin ?? '',
    condiciones: tarifa?.condiciones ?? '',
  })
  const [errores, setErrores] = useState<Partial<Record<Campo, string>>>({})
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const campo = (nombre: keyof typeof f) => ({
    id: nombre,
    value: f[nombre],
    onChange: (e: { target: { value: string } }) => {
      const { value } = e.target
      setF((actual) => ({ ...actual, [nombre]: value }))
      setErrores({})
      setError('')
    },
  })

  async function guardar(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const nuevos: Partial<Record<Campo, string>> = {}
    const valorTexto = f.valor.trim()
    if (!f.categoria) nuevos.categoria = 'Seleccione la categoría.'
    if (!/^\d+([.,]\d{1,2})?$/.test(valorTexto) || Number(valorTexto.replace(',', '.')) <= 0) nuevos.valor = 'Ingrese un valor mayor que 0, con máximo 2 decimales.'
    if (!/^\d+$/.test(f.fraccion) || Number(f.fraccion) <= 0) nuevos.fraccion = 'Ingrese un número entero mayor que 0.'
    if (!/^\d+$/.test(f.tolerancia)) nuevos.tolerancia = 'Ingrese los minutos (0 o más).'
    if (!f.vigenciaInicio) nuevos.vigenciaInicio = 'Indique la fecha inicial.'
    if (!f.vigenciaFin) nuevos.vigenciaFin = 'Indique la fecha final.'
    else if (f.vigenciaFin < f.vigenciaInicio) nuevos.vigenciaFin = 'No puede ser anterior a la fecha inicial.'
    setErrores(nuevos)
    if (Object.keys(nuevos).length) return
    setGuardando(true)
    try {
      await onGuardar({
        categoria: f.categoria as DatosTarifa['categoria'],
        valor: Number(valorTexto.replace(',', '.')),
        unidad: f.unidad as DatosTarifa['unidad'],
        fraccion: Number(f.fraccion),
        toleranciaMinutos: Number(f.tolerancia),
        vigenciaInicio: f.vigenciaInicio,
        vigenciaFin: f.vigenciaFin,
        condiciones: f.condiciones.trim(),
      })
    } catch (e) {
      setError(e instanceof ReglaNegocioError ? e.message : 'No se pudo guardar. Intente nuevamente.')
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={guardar} noValidate className={tarjeta}>
      <h2 className="mb-3 font-semibold">{tarifa ? 'Editar tarifa' : 'Crear tarifa'}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField {...campo('categoria')} label="Categoría" error={errores.categoria}>
          <option value="">Seleccione…</option>
          {CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
        </SelectField>
        <TextField {...campo('valor')} label="Valor (USD)" inputMode="decimal" error={errores.valor} />
        <SelectField {...campo('unidad')} label="Unidad de tiempo">
          {UNIDADES.map((u) => <option key={u}>{u}</option>)}
        </SelectField>
        <TextField {...campo('fraccion')} label="Fracción (bloque)" inputMode="numeric" error={errores.fraccion} />
        <div className="sm:col-span-2">
          <TextField {...campo('tolerancia')} label="Tolerancia (minutos, inclusive)" inputMode="numeric" error={errores.tolerancia} />
        </div>
        <TextField {...campo('vigenciaInicio')} label="Vigencia desde" type="date" error={errores.vigenciaInicio} />
        <TextField {...campo('vigenciaFin')} label="Vigencia hasta" type="date" error={errores.vigenciaFin} />
        <div className="sm:col-span-2">
          <TextField {...campo('condiciones')} label="Condiciones (opcional)" />
        </div>
      </div>
      {error && <p role="alert" className="mt-3 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="submit" disabled={guardando} className={primario}>Guardar tarifa</button>
        <button type="button" onClick={onCancelar} className={secundario}>Cancelar</button>
      </div>
    </form>
  )
}
