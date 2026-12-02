import { ParkingError, type ParkingService, type ParkingSpace, type Stay } from './models'
import { isValidPlate, isVehicleCategory, normalizePlate } from './validation'

interface DemoState {
  spaces: ParkingSpace[]
  stays: Stay[]
  nextTicket: number
}

const storageKey = 'parking-guayas.demo.v1'

function initialState(): DemoState {
  return {
    spaces: Array.from({ length: 12 }, (_, index) => ({
      id: String(index + 1),
      label: `A-${String(index + 1).padStart(2, '0')}`,
      status: index < 3 ? 'occupied' : index === 11 ? 'outOfService' : 'available',
    })),
    stays: [
      { id: 'DEMO-001', plate: 'GBA1234', category: 'car', space: 'A-01', enteredAt: '2026-11-25T13:00:00Z', status: 'active' },
      { id: 'DEMO-002', plate: 'GX123A', category: 'motorcycle', space: 'A-02', enteredAt: '2026-11-25T13:10:00Z', status: 'active' },
      { id: 'DEMO-003', plate: 'GBB2345', category: 'pickup', space: 'A-03', enteredAt: '2026-11-25T13:20:00Z', status: 'active' },
    ],
    nextTicket: 4,
  }
}

export function createDemoService(storage: Pick<Storage, 'getItem' | 'setItem'>): ParkingService {
  function readState(): DemoState {
    const saved = storage.getItem(storageKey)
    return saved ? JSON.parse(saved) as DemoState : initialState()
  }

  return {
    async listSpaces() {
      return readState().spaces
    },
    async registerEntry({ plate, category, spaceId }) {
      const normalizedPlate = normalizePlate(plate)
      if (!isValidPlate(normalizedPlate) || !isVehicleCategory(category) || !spaceId) {
        throw new ParkingError('invalid', 'Completa los datos del vehículo y de la plaza.')
      }

      const state = readState()
      if (!state.spaces.some((space) => space.status === 'available')) {
        throw new ParkingError('no-spaces', 'Ya no hay plazas disponibles.')
      }
      const space = state.spaces.find((candidate) => candidate.id === spaceId)
      if (space?.status !== 'available') {
        throw new ParkingError('space-unavailable', 'La plaza seleccionada ya no está disponible.')
      }
      if (state.stays.some((stay) => stay.plate === normalizedPlate && stay.status === 'active')) {
        throw new ParkingError('active-stay', 'Esta placa ya tiene una estadía activa.')
      }

      const stay: Stay = {
        id: `DEMO-${String(state.nextTicket).padStart(3, '0')}`,
        plate: normalizedPlate,
        category,
        space: space.label,
        enteredAt: new Date().toISOString(),
        status: 'active',
      }
      space.status = 'occupied'
      state.stays.unshift(stay)
      state.nextTicket += 1
      storage.setItem(storageKey, JSON.stringify(state))
      return stay
    },
    async getTicket(id) {
      return readState().stays.find((stay) => stay.id === id) ?? null
    },
    async searchStays({ by, value }) {
      const query = by === 'plate' ? normalizePlate(value) : value.trim().toUpperCase()
      return readState().stays.filter((stay) => (by === 'plate' ? stay.plate : stay.id) === query)
    },
  }
}
