import { vehicleCategories, type Stay } from './models'

const dateFormat = new Intl.DateTimeFormat('es-EC', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Guayaquil',
})

export function StayDetails({ stay }: { stay: Stay }) {
  return <dl className="stay-details">
    <div><dt>Ticket</dt><dd>{stay.id}</dd></div>
    <div><dt>Placa</dt><dd>{stay.plate}</dd></div>
    <div><dt>Categoría</dt><dd>{vehicleCategories[stay.category]}</dd></div>
    <div><dt>Plaza</dt><dd>{stay.space}</dd></div>
    <div><dt>Fecha y hora de ingreso (Ecuador)</dt><dd><time dateTime={stay.enteredAt}>{dateFormat.format(new Date(stay.enteredAt))}</time></dd></div>
    <div><dt>Estado</dt><dd><span className={`pill ${stay.status === 'active' ? 'available' : 'outOfService'}`}>{stay.status === 'active' ? 'Activa' : 'Finalizada'}</span></dd></div>
  </dl>
}
