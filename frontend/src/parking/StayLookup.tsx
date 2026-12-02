import { useCallback, useState, type FormEvent } from 'react'
import { errorMessage, ParkingError, type StaySearch } from './models'
import { parkingService } from './service'
import { StayDetails } from './StayDetails'
import { useRequest } from './useRequest'
import { isCompleteStay, isValidPlate, normalizePlate } from './validation'

function Results({ search }: { search: StaySearch }) {
  const request = useCallback(async () => {
    const stays = await parkingService.searchStays(search)
    if (!stays.every(isCompleteStay)) throw new ParkingError('invalid-response', 'La búsqueda devolvió datos incompletos.')
    return stays
  }, [search])
  const results = useRequest(request)

  if (results.status === 'loading') return <p role="status">Buscando estadías…</p>
  if (results.status === 'error') return <p className="notice error" role="alert">{errorMessage(results.error, 'No se pudo realizar la búsqueda.')}</p>
  if (results.data.length === 0) return <p className="notice" role="status">No se encontraron estadías para «{search.value}».</p>

  return <section className="results" aria-label="Resultados">
    <p role="status">{results.data.length === 1 ? '1 estadía encontrada' : `${results.data.length} estadías encontradas`}</p>
    {results.data.map((stay) => <article className="card" key={stay.id}><StayDetails stay={stay} /></article>)}
  </section>
}

export function StayLookup({ initialTicket }: { initialTicket: string }) {
  const [by, setBy] = useState<StaySearch['by']>(initialTicket ? 'ticket' : 'plate')
  const [value, setValue] = useState(initialTicket)
  const [error, setError] = useState('')
  const [query, setQuery] = useState<{ search: StaySearch; sequence: number } | null>(initialTicket ? { search: { by: 'ticket', value: initialTicket }, sequence: 0 } : null)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalized = by === 'plate' ? normalizePlate(value) : value.trim()
    const message = !normalized ? 'Ingresa un valor para buscar.' : by === 'plate' && !isValidPlate(normalized) ? 'Ingresa una placa válida.' : ''
    setError(message)
    if (message) {
      setQuery(null)
      event.currentTarget.querySelector('input')?.focus()
      return
    }
    setQuery((previous) => ({ search: { by, value: normalized }, sequence: (previous?.sequence ?? 0) + 1 }))
  }

  return <>
    <h1>Consultar estadías</h1>
    <form className="card lookup-form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="lookup-by">Buscar por</label>
        <select id="lookup-by" value={by} onChange={(event) => {
          setBy(event.target.value === 'ticket' ? 'ticket' : 'plate')
          setValue('')
          setQuery(null)
          setError('')
        }}>
          <option value="plate">Placa</option>
          <option value="ticket">Identificador de ticket</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="lookup-value">{by === 'plate' ? 'Placa del vehículo' : 'Identificador de ticket'}</label>
        <input id="lookup-value" value={value} onChange={(event) => { setValue(event.target.value); setQuery(null); setError('') }} required aria-invalid={Boolean(error)} aria-describedby={error ? 'lookup-error' : undefined} />
        {error && <p id="lookup-error" className="field-error" role="alert">{error}</p>}
      </div>
      <button className="button" type="submit">Buscar</button>
    </form>
    {query && <Results key={query.sequence} search={query.search} />}
  </>
}
