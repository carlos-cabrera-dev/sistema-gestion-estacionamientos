import { createDemoService } from './demoService'
import { ParkingError, type ParkingService } from './models'

export function createApiService(): ParkingService {
  async function unavailable(): Promise<never> {
    throw new ParkingError('api-pending', 'La API de estacionamiento aún no ofrece esta operación.')
  }

  return {
    listSpaces: unavailable,
    registerEntry: unavailable,
    getTicket: unavailable,
    searchStays: unavailable,
  }
}

export const isDemo = import.meta.env.DEV && !import.meta.env.SSR && import.meta.env.VITE_PARKING_MODE === 'demo'
export const parkingService = isDemo ? createDemoService(window.sessionStorage) : createApiService()
