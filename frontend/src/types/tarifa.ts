// Basado en la clase Tarifa (Figura 7), el boceto de la Figura 20 y el caso de uso UC-09.
export const CATEGORIAS = ['Automóvil', 'Motocicleta', 'Camioneta'] as const
export const UNIDADES = ['minutos', 'horas'] as const

export type Tarifa = {
  idTarifa: number
  categoria: (typeof CATEGORIAS)[number]
  valor: number
  unidad: (typeof UNIDADES)[number]
  /** Tamaño del bloque de cobro, expresado en la unidad elegida. */
  fraccion: number
  /** Minutos de tolerancia, inclusive. */
  toleranciaMinutos: number
  /** Fechas en formato AAAA-MM-DD. */
  vigenciaInicio: string
  vigenciaFin: string
  condiciones: string
}

export type DatosTarifa = Omit<Tarifa, 'idTarifa'>
