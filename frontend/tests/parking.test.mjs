import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true, ws: false } })
after(() => vite.close())

const { createDemoService } = await vite.ssrLoadModule('/src/parking/demoService.ts')
const { isCompleteStay, isValidPlate, normalizePlate } = await vite.ssrLoadModule('/src/parking/validation.ts')
const { createApiService } = await vite.ssrLoadModule('/src/parking/service.ts')

function demo() {
  const saved = new Map()
  const storage = { getItem: (key) => saved.get(key), setItem: (key, value) => saved.set(key, value) }
  return { service: createDemoService(storage), storage }
}

test('el panel distingue 12 plazas: 8 disponibles, 3 ocupadas y 1 fuera de servicio', async () => {
  const { service } = demo()
  const spaces = await service.listSpaces()
  assert.equal(spaces.length, 12)
  assert.equal(spaces.filter((space) => space.status === 'available').length, 8)
  assert.equal(spaces.filter((space) => space.status === 'occupied').length, 3)
  assert.equal(spaces.filter((space) => space.status === 'outOfService').length, 1)
})

test('valida placas y rechaza campos incompletos', async () => {
  const { service } = demo()
  assert.equal(normalizePlate(' gbb-7654 '), 'GBB7654')
  assert.equal(isValidPlate('GBB7654'), true)
  assert.equal(isValidPlate('123456'), false)
  assert.equal(isValidPlate('X!2'), false)
  await assert.rejects(service.registerEntry({ plate: '', category: 'car', spaceId: '4' }), { code: 'invalid' })
  await assert.rejects(service.registerEntry({ plate: 'GBB7654', category: '', spaceId: '4' }), { code: 'invalid' })
  await assert.rejects(service.registerEntry({ plate: 'GBB7654', category: 'car', spaceId: '' }), { code: 'invalid' })
})

test('registra, ocupa la plaza, conserva el ticket y permite buscar por placa e identificador', async () => {
  const { service, storage } = demo()
  const stay = await service.registerEntry({ plate: 'GBC-1234', category: 'pickup', spaceId: '4' })
  assert.equal(isCompleteStay(stay), true)
  assert.equal(isCompleteStay({ ...stay, enteredAt: '' }), false)
  assert.equal(stay.space, 'A-04')
  assert.match(stay.id, /^DEMO-/)
  const reopened = createDemoService(storage)
  assert.equal((await reopened.listSpaces()).find((space) => space.id === '4')?.status, 'occupied')
  assert.deepEqual(await reopened.getTicket(stay.id), stay)
  assert.deepEqual(await reopened.searchStays({ by: 'plate', value: 'gbc-1234' }), [stay])
  assert.deepEqual(await reopened.searchStays({ by: 'ticket', value: stay.id }), [stay])
  assert.deepEqual(await reopened.searchStays({ by: 'plate', value: 'ZZZ-9999' }), [])
  assert.equal(await reopened.getTicket('DEMO-999'), null)
})

test('rechaza plazas ocupadas, reservas simultáneas y cero cupos', async () => {
  const { service } = demo()
  const entry = { plate: 'GBC1234', category: 'car', spaceId: '1' }
  await assert.rejects(service.registerEntry(entry), { code: 'space-unavailable' })
  const submissions = await Promise.allSettled([
    service.registerEntry({ ...entry, spaceId: '4' }),
    service.registerEntry({ ...entry, spaceId: '4', plate: 'GBC5678' }),
  ])
  assert.deepEqual(submissions.map(({ status }) => status), ['fulfilled', 'rejected'])
  assert.equal(submissions[1].reason.code, 'space-unavailable')
  for (let id = 5; id <= 11; id++) {
    await service.registerEntry({ ...entry, spaceId: String(id), plate: `GBA99${id}` })
  }
  await assert.rejects(service.registerEntry({ ...entry, spaceId: '11' }), { code: 'no-spaces' })
})

test('rechaza una segunda estadía activa de la misma placa sin consumir plaza ni ticket', async () => {
  const { service } = demo()
  const first = await service.registerEntry({ plate: 'GBC-1234', category: 'car', spaceId: '4' })
  await assert.rejects(service.registerEntry({ plate: ' gbc1234 ', category: 'pickup', spaceId: '5' }), { code: 'active-stay' })
  assert.equal((await service.listSpaces()).find((space) => space.id === '5')?.status, 'available')
  assert.deepEqual(await service.searchStays({ by: 'plate', value: 'GBC1234' }), [first])
  const next = await service.registerEntry({ plate: 'GBC5678', category: 'pickup', spaceId: '5' })
  assert.equal(next.id, 'DEMO-005')
})

test('informa errores de almacenamiento y el modo API no confirma ingresos simulados', async () => {
  const service = createDemoService({ getItem: () => null, setItem: () => { throw new Error('Almacenamiento no disponible') } })
  const entry = { plate: 'GBC1234', category: 'car', spaceId: '4' }
  await assert.rejects(service.registerEntry(entry), /Almacenamiento no disponible/)
  assert.equal((await service.listSpaces()).find((space) => space.id === '4')?.status, 'available')
  const api = createApiService()
  await assert.rejects(api.registerEntry(entry), { code: 'api-pending' })
  await assert.rejects(api.listSpaces(), { code: 'api-pending' })
})
