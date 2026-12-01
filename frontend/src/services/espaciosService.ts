import type { DatosEspacio, Espacio } from '../types/espacio'

import { ReglaNegocioError } from './errores'

export interface EspaciosService {
  listar(): Promise<Espacio[]>
  crear(datos: DatosEspacio): Promise<Espacio>
  actualizar(idEspacio: number, datos: DatosEspacio): Promise<Espacio>
}

// DATOS DE PRUEBA EN MEMORIA: se pierden al recargar la página.
// Cuando exista la API, reemplazar este objeto por uno que use fetch.
// Las reglas también deben validarse en el backend.
let espacios: Espacio[] = [
  { idEspacio: 1, codigo: 'A-01', ubicacion: 'Nivel 1', estado: 'Disponible', observacion: '' },
  { idEspacio: 2, codigo: 'A-02', ubicacion: 'Nivel 1', estado: 'Ocupado', observacion: '' },
  { idEspacio: 3, codigo: 'A-03', ubicacion: 'Nivel 2', estado: 'FueraDeServicio', observacion: 'Mantenimiento preventivo' },
  { idEspacio: 4, codigo: 'A-04', ubicacion: 'Nivel 1', estado: 'Disponible', observacion: '' },
  { idEspacio: 5, codigo: 'A-05', ubicacion: 'Nivel 2', estado: 'FueraDeServicio', observacion: '' },
]

function validarCodigo(codigo: string, idActual?: number) {
  if (espacios.some((e) => e.idEspacio !== idActual && e.codigo.toUpperCase() === codigo.toUpperCase())) {
    throw new ReglaNegocioError(`Ya existe una plaza con el código ${codigo}.`)
  }
}

function validarOcupado() {
  throw new ReglaNegocioError('El estado Ocupado solo se asigna al registrar el ingreso de un vehículo.')
}

export const espaciosService: EspaciosService = {
  async listar() {
    return [...espacios]
  },
  async crear(datos) {
    validarCodigo(datos.codigo)
    if (datos.estado === 'Ocupado') validarOcupado()
    const nuevo = { ...datos, idEspacio: Math.max(0, ...espacios.map((e) => e.idEspacio)) + 1 }
    espacios = [...espacios, nuevo]
    return nuevo
  },
  async actualizar(idEspacio, datos) {
    const actual = espacios.find((e) => e.idEspacio === idEspacio)
    if (!actual) throw new ReglaNegocioError('La plaza ya no existe.')
    validarCodigo(datos.codigo, idEspacio)
    if (actual.estado === 'Ocupado' && datos.estado !== 'Ocupado') {
      throw new ReglaNegocioError(`No se puede cambiar el estado de ${actual.codigo}: tiene una estadía activa.`)
    }
    if (actual.estado !== 'Ocupado' && datos.estado === 'Ocupado') validarOcupado()
    const actualizado = { ...datos, idEspacio }
    espacios = espacios.map((e) => (e.idEspacio === idEspacio ? actualizado : e))
    return actualizado
  },
}
