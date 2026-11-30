import { vehicleCategories, type VehicleCategory, type Stay } from './models'

export function normalizePlate(value: string) {
  return value.trim().toUpperCase().replace(/[\s-]/g, '')
}

export function isVehicleCategory(value: string): value is VehicleCategory {
  return Object.hasOwn(vehicleCategories, value)
}

export function isValidPlate(value: string) {
  return /^[A-Z0-9]{5,8}$/.test(value) && /[A-Z]/.test(value) && /[0-9]/.test(value)
}

export function isCompleteStay(value: unknown): value is Stay {
  if (typeof value !== 'object' || value === null) return false
  const stay = value as Record<string, unknown>
  return typeof stay.id === 'string' && stay.id.trim().length > 0 &&
    typeof stay.plate === 'string' && stay.plate.trim().length > 0 &&
    typeof stay.space === 'string' && stay.space.trim().length > 0 &&
    typeof stay.category === 'string' && isVehicleCategory(stay.category) &&
    typeof stay.enteredAt === 'string' && Number.isFinite(Date.parse(stay.enteredAt)) &&
    (stay.status === 'active' || stay.status === 'closed')
}
