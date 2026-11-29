import { errorMessage, type SpaceStatus } from './models'
import { parkingService } from './service'
import { useRequest } from './useRequest'

const statusLabels: Record<SpaceStatus, string> = {
  available: 'Disponible',
  occupied: 'Ocupada',
  outOfService: 'Fuera de servicio',
}

export function Dashboard() {
  const spaces = useRequest(parkingService.listSpaces)

  return <>
    <div className="view-heading">
      <h1>Panel operativo</h1>
      <a className="button" href="#/ingreso">Registrar ingreso</a>
    </div>
    {spaces.status === 'loading' && <p role="status">Cargando plazas…</p>}
    {spaces.status === 'error' && <p className="notice error" role="alert">{errorMessage(spaces.error, 'No se pudieron cargar las plazas.')}</p>}
    {spaces.status === 'ready' && <>
      <dl className="stats">
        <div><dt>Total de plazas</dt><dd>{spaces.data.length}</dd></div>
        <div><dt>Disponibles</dt><dd>{spaces.data.filter((space) => space.status === 'available').length}</dd></div>
        <div><dt>Ocupadas</dt><dd>{spaces.data.filter((space) => space.status === 'occupied').length}</dd></div>
        <div><dt>Fuera de servicio</dt><dd>{spaces.data.filter((space) => space.status === 'outOfService').length}</dd></div>
      </dl>
      <section className="card" aria-labelledby="spaces-title">
        <h2 id="spaces-title">Estado de las plazas</h2>
        {spaces.data.length === 0 ? <p>No hay plazas registradas.</p> : <ul className="spaces">
          {spaces.data.map((space) => <li key={space.id}>
            <strong>{space.label}</strong>
            <span className={`pill ${space.status}`}>{statusLabels[space.status]}</span>
          </li>)}
        </ul>}
      </section>
    </>}
  </>
}
