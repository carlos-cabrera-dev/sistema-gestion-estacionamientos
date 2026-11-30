import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const demoStorageKey = 'parking-guayas.demo.v1'
let browser
let server
let baseUrl

before(async () => {
  process.env.VITE_PARKING_MODE = 'demo'
  server = await createServer({ server: { host: '127.0.0.1', port: 4173, ws: false } })
  await server.listen()
  baseUrl = `http://127.0.0.1:${server.httpServer.address().port}/`
  browser = await chromium.launch()
})

after(async () => {
  try {
    await browser?.close()
  } finally {
    await server?.close()
  }
})

async function openPage(context, viewport) {
  const page = await browser.newPage({ viewport })
  page.setDefaultTimeout(6000)
  const pageErrors = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  context.after(async () => {
    await page.close()
    assert.deepEqual(pageErrors, [], 'El navegador no debe reportar excepciones de ejecución')
  })
  await page.goto(baseUrl)
  await page.getByText(/Modo demostración/).waitFor()
  return page
}

function operation(page, name) {
  return page.getByRole('navigation', { name: 'Operaciones' }).getByRole('link', { name, exact: true })
}

async function readCounts(page) {
  await page.getByRole('heading', { name: 'Estado de las plazas' }).waitFor()
  return page.locator('.stats dd').allTextContents()
}

async function assertFits(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true)
}

for (const [label, viewport] of [
  ['escritorio', { width: 1440, height: 900 }],
  ['móvil', { width: 390, height: 844 }],
]) {
  test(`recorrido completo en ${label}, con conteos y búsqueda por ticket y placa`, async (context) => {
    const page = await openPage(context, viewport)
    assert.deepEqual(await readCounts(page), ['12', '8', '3', '1'])
    await assertFits(page)

    await operation(page, 'Registrar salida').click()
    await page.getByText('El módulo de salida aún no está disponible.').waitFor()
    await operation(page, 'Registrar ingreso').focus()
    await page.keyboard.press('Enter')
    await page.getByRole('heading', { name: 'Registrar ingreso' }).waitFor()
    await page.waitForFunction(() => document.activeElement?.tagName === 'MAIN')
    await assertFits(page)

    const category = page.getByLabel('Categoría del vehículo')
    assert.deepEqual(await category.getByRole('option').allTextContents(), [
      'Selecciona una categoría', 'Automóvil', 'Motocicleta', 'Camioneta',
    ])
    const space = page.getByLabel('Plaza disponible')
    await space.getByRole('option', { name: 'A-04' }).waitFor({ state: 'attached' })
    assert.equal(await space.getByRole('option', { name: 'A-01' }).count(), 0)
    assert.equal(await space.getByRole('option', { name: 'A-12' }).count(), 0)
    await page.getByLabel('Placa', { exact: true }).fill('gbc-1234')
    await category.selectOption('car')
    await space.selectOption({ label: 'A-04' })
    await page.getByRole('button', { name: 'Confirmar ingreso' }).click()

    await page.getByRole('heading', { name: 'Ticket de ingreso' }).waitFor()
    const ticket = page.locator('main .stay-details')
    await ticket.getByText('DEMO-004', { exact: true }).waitFor()
    const details = await ticket.locator('dd').allTextContents()
    assert.deepEqual(details.slice(0, 4), ['DEMO-004', 'GBC1234', 'Automóvil', 'A-04'])
    const enteredAt = await ticket.locator('time').getAttribute('datetime')
    assert.ok(Number.isFinite(Date.parse(enteredAt)))
    assert.ok(details[4].trim())
    assert.equal(details[5], 'Activa')
    await assertFits(page)
    await page.reload()
    await ticket.getByText('DEMO-004', { exact: true }).waitFor()

    await page.getByRole('link', { name: 'Consultar estadía', exact: true }).click()
    const result = page.getByRole('region', { name: 'Resultados' })
    await result.getByText('DEMO-004', { exact: true }).waitFor()
    assert.deepEqual(await result.locator('dd').allTextContents(), details)
    assert.equal(await result.locator('time').getAttribute('datetime'), enteredAt)
    await assertFits(page)

    await page.getByLabel('Buscar por').selectOption('plate')
    const query = page.getByLabel('Placa del vehículo')
    const search = page.getByRole('button', { name: 'Buscar' })
    await search.click()
    await page.getByText('Ingresa un valor para buscar.').waitFor()
    await query.fill('GBC-1234')
    await search.click()
    await result.getByText('DEMO-004', { exact: true }).waitFor()
    assert.deepEqual(await result.locator('dd').allTextContents(), details)
    await query.fill('ZZZ-9999')
    await search.click()
    await page.getByText(/No se encontraron estadías/).waitFor()
    assert.equal(await result.count(), 0)

    await operation(page, 'Panel operativo').click()
    assert.deepEqual(await readCounts(page), ['12', '7', '4', '1'])
    await page.getByRole('listitem').filter({ hasText: 'A-04' }).getByText('Ocupada').waitFor()
    await operation(page, 'Registrar ingreso').click()
    await space.getByRole('option', { name: 'A-05' }).waitFor({ state: 'attached' })
    assert.equal(await space.getByRole('option', { name: 'A-04' }).count(), 0)
  })
}

test('valida el formulario y rechaza una placa duplicada y una plaza ocupada desde que se cargó el formulario', async (context) => {
  const page = await openPage(context)
  await operation(page, 'Registrar ingreso').click()
  const submit = page.getByRole('button', { name: 'Confirmar ingreso' })
  const plate = page.getByLabel('Placa', { exact: true })
  const space = page.getByLabel('Plaza disponible')
  await submit.click()
  for (const message of ['Ingresa la placa.', 'Selecciona una categoría.', 'Selecciona una plaza.']) {
    await page.getByText(message, { exact: true }).waitFor()
  }
  await plate.fill('X!2')
  await submit.click()
  await page.getByText(/Ingresa entre 5 y 8 caracteres/).waitFor()
  await plate.fill('gba-1234')
  assert.equal(await plate.getAttribute('aria-invalid'), 'false')
  await page.getByLabel('Categoría del vehículo').selectOption('motorcycle')
  await space.selectOption({ label: 'A-04' })
  await submit.click()
  await page.getByText('Esta placa ya tiene una estadía activa.').waitFor()
  assert.equal(await plate.getAttribute('aria-describedby'), 'error-plate')
  assert.equal(await plate.evaluate((input) => document.activeElement === input), true)
  await plate.fill('GBC-5678')
  assert.equal(await page.getByText('Esta placa ya tiene una estadía activa.').count(), 0)
  assert.equal(await space.inputValue(), '4')

  await submit.click()
  await page.getByText('DEMO-004', { exact: true }).waitFor()
  await operation(page, 'Registrar ingreso').click()
  await plate.fill('GBC-5679')
  await page.getByLabel('Categoría del vehículo').selectOption('pickup')
  await space.selectOption({ label: 'A-05' })
  await page.evaluate((key) => {
    const state = JSON.parse(sessionStorage.getItem(key))
    state.spaces.find((candidate) => candidate.id === '5').status = 'occupied'
    sessionStorage.setItem(key, JSON.stringify(state))
  }, demoStorageKey)
  await submit.click()
  await page.getByText('La plaza seleccionada ya no está disponible.').waitFor()
  await space.getByRole('option', { name: 'A-05' }).waitFor({ state: 'detached' })
  await space.getByRole('option', { name: 'A-06' }).waitFor({ state: 'attached' })
  assert.equal(await space.inputValue(), '')
  assert.equal(await page.getByRole('heading', { name: 'Ticket de ingreso' }).count(), 0)
})

test('muestra capacidad agotada, ticket inexistente y fallo de conexión', async (context) => {
  const page = await openPage(context)
  await readCounts(page)
  await page.evaluate((key) => {
    const spaces = Array.from({ length: 12 }, (_, index) => ({
      id: String(index + 1), label: `A-${index + 1}`, status: 'occupied',
    }))
    sessionStorage.setItem(key, JSON.stringify({ spaces, stays: [], nextTicket: 1 }))
  }, demoStorageKey)
  await operation(page, 'Registrar ingreso').click()
  await page.getByText('No hay plazas disponibles.').waitFor()
  assert.equal(await page.getByRole('button', { name: 'Confirmar ingreso' }).isDisabled(), true)
  await page.goto(`${baseUrl}#/ticket?id=DEMO-999`)
  await page.getByText('No se encontró el ticket.').waitFor()
  await page.route('**/api/health', (route) => route.abort())
  await page.getByRole('button', { name: 'Comprobar conexión con la API' }).click()
  await page.getByText('No se pudo conectar con la API').waitFor()
})
