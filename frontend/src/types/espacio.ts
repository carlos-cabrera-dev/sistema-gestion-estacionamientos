// Según la clase Espacio y la enumeración EstadoEspacio del diagrama de clases (Figura 7).
export type EstadoEspacio = 'Disponible' | 'Ocupado' | 'FueraDeServicio'

export const ESTADOS: Record<EstadoEspacio, { etiqueta: string; descripcion: string; color: string }> = {
  Disponible: { etiqueta: 'Disponible', descripcion: 'Puede ser asignada a un ingreso.', color: 'bg-green-100 text-green-800' },
  Ocupado: { etiqueta: 'Ocupado', descripcion: 'Existe una estadía activa.', color: 'bg-red-100 text-red-800' },
  FueraDeServicio: { etiqueta: 'Fuera de servicio', descripcion: 'No puede asignarse.', color: 'bg-slate-200 text-slate-700' },
}

export type Espacio = {
  idEspacio: number
  codigo: string
  ubicacion: string
  estado: EstadoEspacio
  /** Aparece en el boceto de edición (Figura 19), no en el diagrama de clases. */
  observacion: string
}

export type DatosEspacio = Omit<Espacio, 'idEspacio'>
