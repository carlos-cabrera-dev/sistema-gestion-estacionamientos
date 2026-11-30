import { useCallback } from 'react'
import { errorMessage } from './models'
import { parkingService } from './service'
import { StayDetails } from './StayDetails'
import { useRequest } from './useRequest'
import { isCompleteStay } from './validation'

export function Ticket({ id }: { id: string }) {
  const request = useCallback(() => id ? parkingService.getTicket(id) : Promise.resolve(null), [id])
  const ticket = useRequest(request)

  return <>
    <h1>Ticket de ingreso</h1>
    {ticket.status === 'loading' && <p role="status">Cargando ticket…</p>}
    {ticket.status === 'error' && <p className="notice error" role="alert">{errorMessage(ticket.error, 'No se pudo cargar el ticket.')}</p>}
    {ticket.status === 'ready' && (ticket.data === null ? <p className="notice" role="status">No se encontró el ticket.</p> :
      !isCompleteStay(ticket.data) ? <p className="notice error" role="alert">El ticket recibido está incompleto.</p> :
      <div className="card">
        <StayDetails stay={ticket.data} />
        <a className="button ticket-action" href={`#/consulta?ticket=${encodeURIComponent(ticket.data.id)}`}>Consultar estadía</a>
      </div>)}
  </>
}
