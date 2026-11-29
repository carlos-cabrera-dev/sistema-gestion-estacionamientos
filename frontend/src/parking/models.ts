export const vehicleCategories = {
  car: 'Automóvil',
  motorcycle: 'Motocicleta',
  pickup: 'Camioneta',
} as const

export type VehicleCategory = keyof typeof vehicleCategories
export type SpaceStatus = 'available' | 'occupied' | 'outOfService'

export interface ParkingSpace {
  id: string
  label: string
  status: SpaceStatus
}

export interface EntryInput {
  plate: string
  category: VehicleCategory
  spaceId: string
}

export interface Stay {
  id: string
  plate: string
  category: VehicleCategory
  space: string
  enteredAt: string
  status: 'active' | 'closed'
}

export interface StaySearch {
  by: 'plate' | 'ticket'
  value: string
}

export interface ParkingService {
  listSpaces(): Promise<ParkingSpace[]>
  registerEntry(input: EntryInput): Promise<Stay>
  getTicket(id: string): Promise<Stay | null>
  searchStays(search: StaySearch): Promise<Stay[]>
}

export class ParkingError extends Error {
  constructor(readonly code: 'invalid' | 'space-unavailable' | 'no-spaces' | 'api-pending' | 'invalid-response' | 'active-stay', message: string) {
    super(message)
  }
}

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof ParkingError ? error.message : fallback
}
