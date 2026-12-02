// Clases Usuario y Rol (Figura 7). Roles según la sección 7.2 del Documento Visión.
export const ROLES = ['Administrador', 'Operador', 'Cajero', 'Supervisor', 'Gerencia'] as const
export const ESTADOS_USUARIO = ['Activo', 'Bloqueado', 'Desactivado'] as const

export type Rol = (typeof ROLES)[number]
export type EstadoUsuario = (typeof ESTADOS_USUARIO)[number]

// La contraseña no se maneja aquí: debe definirse junto con el backend.
export type Usuario = {
  idUsuario: number
  nombre: string
  usuario: string
  rol: Rol
  estado: EstadoUsuario
}

export type DatosUsuario = Omit<Usuario, 'idUsuario'>
