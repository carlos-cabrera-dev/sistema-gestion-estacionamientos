import type { DatosTarifa, Tarifa } from '../types/tarifa'
import { ReglaNegocioError } from './errores'

// DATOS DE PRUEBA EN MEMORIA: reemplazar por llamadas a la API cuando exista.
const base = { unidad: 'minutos', fraccion: 30, toleranciaMinutos: 10, vigenciaInicio: '2026-11-01', vigenciaFin: '2026-12-31', condiciones: '' } as const
let tarifas: Tarifa[] = [
  { ...base, idTarifa: 1, categoria: 'Automóvil', valor: 0.5 },
  { ...base, idTarifa: 2, categoria: 'Motocicleta', valor: 0.25 },
  { ...base, idTarifa: 3, categoria: 'Camioneta', valor: 0.75 },
]

function validarVigencia(datos: DatosTarifa, idActual?: number) {
  const cruce = tarifas.find((t) => t.idTarifa !== idActual && t.categoria === datos.categoria
    && datos.vigenciaInicio <= t.vigenciaFin && datos.vigenciaFin >= t.vigenciaInicio)
  if (cruce) throw new ReglaNegocioError(`La vigencia se cruza con otra tarifa de ${datos.categoria} (${cruce.vigenciaInicio} a ${cruce.vigenciaFin}).`)
}

export const tarifasService = {
  async listar(): Promise<Tarifa[]> {
    return [...tarifas]
  },
  /** Sin idTarifa registra una nueva; con idTarifa actualiza. */
  async guardar(datos: DatosTarifa, idTarifa?: number): Promise<void> {
    validarVigencia(datos, idTarifa)
    if (idTarifa === undefined) {
      tarifas = [...tarifas, { ...datos, idTarifa: Math.max(0, ...tarifas.map((t) => t.idTarifa)) + 1 }]
    } else {
      tarifas = tarifas.map((t) => (t.idTarifa === idTarifa ? { ...datos, idTarifa } : t))
    }
  },
}
