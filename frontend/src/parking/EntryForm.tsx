import { useRef, useState, type FormEvent } from 'react'
import { errorMessage, ParkingError, vehicleCategories } from './models'
import { parkingService } from './service'
import { useRequest } from './useRequest'
import { isCompleteStay, isValidPlate, isVehicleCategory, normalizePlate } from './validation'

type FieldErrors = { plate?: string; category?: string; space?: string }

export function EntryForm() {
  const [revision, setRevision] = useState(0)
  const spaces = useRequest(parkingService.listSpaces, revision)
  const [plate, setPlate] = useState('')
  const [category, setCategory] = useState('')
  const [spaceId, setSpaceId] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [failure, setFailure] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const pending = useRef(false)
  const available = spaces.status === 'ready' ? spaces.data.filter((space) => space.status === 'available') : []

  function clearFieldError(field: keyof FieldErrors) {
    setErrors((previous) => previous[field] ? { ...previous, [field]: undefined } : previous)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    const form = event.currentTarget
    setFailure('')
    const normalizedPlate = normalizePlate(plate)
    const nextErrors = {
      plate: !normalizedPlate ? 'Ingresa la placa.' : !isValidPlate(normalizedPlate) ? 'Ingresa entre 5 y 8 caracteres con letras y números.' : undefined,
      category: isVehicleCategory(category) ? undefined : 'Selecciona una categoría.',
      space: !spaceId ? 'Selecciona una plaza.' : !available.some((space) => space.id === spaceId) ? 'Selecciona una plaza disponible.' : undefined,
    }
    setErrors(nextErrors)
    if (nextErrors.plate || nextErrors.category || nextErrors.space || !isVehicleCategory(category)) {
      const firstInvalid = nextErrors.plate ? 'plate' : nextErrors.category ? 'category' : 'space'
      form.querySelector<HTMLElement>(`#entry-${firstInvalid}`)?.focus()
      return
    }

    pending.current = true
    setSubmitting(true)
    const startingRoute = window.location.hash
    try {
      const stay = await parkingService.registerEntry({ plate: normalizedPlate, category, spaceId })
      if (!isCompleteStay(stay)) {
        throw new ParkingError('invalid-response', 'La confirmación está incompleta. Consulta la estadía por placa antes de reintentar.')
      }
      if (window.location.hash === startingRoute) window.location.hash = `/ticket?id=${encodeURIComponent(stay.id)}`
    } catch (error) {
      if (error instanceof ParkingError && error.code === 'active-stay') {
        setErrors({ plate: error.message })
        form.querySelector<HTMLInputElement>('#entry-plate')?.focus()
      } else {
        setFailure(errorMessage(error, 'No se pudo confirmar el ingreso. Consulta la estadía por placa antes de reintentar.'))
        if (error instanceof ParkingError && (error.code === 'space-unavailable' || error.code === 'no-spaces')) {
          setSpaceId('')
          setRevision((value) => value + 1)
        }
      }
    } finally {
      pending.current = false
      setSubmitting(false)
    }
  }

  return <>
    <h1>Registrar ingreso</h1>
    <form className="card form-card" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="entry-plate">Placa</label>
        <input id="entry-plate" value={plate} onChange={(event) => {
          setPlate(event.target.value)
          clearFieldError('plate')
        }} placeholder="GBA-1234" autoCapitalize="characters" required aria-invalid={Boolean(errors.plate)} aria-describedby={errors.plate ? 'error-plate' : undefined} />
        {errors.plate && <p id="error-plate" className="field-error" role="alert">{errors.plate}</p>}
      </div>
      <div className="field">
        <label htmlFor="entry-category">Categoría del vehículo</label>
        <select id="entry-category" value={category} onChange={(event) => {
          setCategory(event.target.value)
          clearFieldError('category')
        }} required aria-invalid={Boolean(errors.category)} aria-describedby={errors.category ? 'error-category' : undefined}>
          <option value="">Selecciona una categoría</option>
          {Object.entries(vehicleCategories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        {errors.category && <p id="error-category" className="field-error" role="alert">{errors.category}</p>}
      </div>
      <div className="field">
        <label htmlFor="entry-space">Plaza disponible</label>
        <select id="entry-space" value={spaceId} onChange={(event) => {
          setSpaceId(event.target.value)
          clearFieldError('space')
        }} disabled={available.length === 0} required aria-invalid={Boolean(errors.space)} aria-describedby={errors.space ? 'error-space' : undefined}>
          <option value="">Selecciona una plaza</option>
          {available.map((space) => <option key={space.id} value={space.id}>{space.label}</option>)}
        </select>
        {errors.space && <p id="error-space" className="field-error" role="alert">{errors.space}</p>}
      </div>
      {spaces.status === 'loading' && <p role="status">Cargando plazas…</p>}
      {spaces.status === 'error' && <p className="notice error" role="alert">{errorMessage(spaces.error, 'No se pudieron cargar las plazas.')}</p>}
      {spaces.status === 'ready' && available.length === 0 && <p className="notice" role="status">No hay plazas disponibles.</p>}
      {failure && <p className="notice error" role="alert">{failure}</p>}
      <button className="button" type="submit" disabled={submitting || available.length === 0}>{submitting ? 'Confirmando…' : 'Confirmar ingreso'}</button>
    </form>
  </>
}
