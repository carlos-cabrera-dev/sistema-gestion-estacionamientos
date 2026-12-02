import type { DatosUsuario, Usuario } from '../types/usuario'
import { ReglaNegocioError } from './errores'

// DATOS DE PRUEBA EN MEMORIA (Figura 21): reemplazar por llamadas a la API.
// Los permisos deben validarse también en el backend.
let usuarios: Usuario[] = [
  { idUsuario: 1, usuario: 'jperez', nombre: 'Juan Pérez', rol: 'Operador', estado: 'Activo' },
  { idUsuario: 2, usuario: 'mlopez', nombre: 'María López', rol: 'Cajero', estado: 'Activo' },
  { idUsuario: 3, usuario: 'aadmin', nombre: 'Ana Torres', rol: 'Administrador', estado: 'Activo' },
  { idUsuario: 4, usuario: 'cruiz', nombre: 'Carlos Ruiz', rol: 'Supervisor', estado: 'Bloqueado' },
]

const adminActivo = (u: DatosUsuario) => u.rol === 'Administrador' && u.estado === 'Activo'

export const usuariosService = {
  async listar(): Promise<Usuario[]> {
    return [...usuarios]
  },
  /** Sin idUsuario crea la cuenta; con idUsuario la actualiza. */
  async guardar(datos: DatosUsuario, idUsuario?: number): Promise<void> {
    if (usuarios.some((u) => u.idUsuario !== idUsuario && u.usuario.toLowerCase() === datos.usuario.toLowerCase())) {
      throw new ReglaNegocioError(`El usuario ${datos.usuario} ya existe.`)
    }
    const siguientes = idUsuario === undefined
      ? [...usuarios, { ...datos, idUsuario: Math.max(0, ...usuarios.map((u) => u.idUsuario)) + 1 }]
      : usuarios.map((u) => (u.idUsuario === idUsuario ? { ...datos, idUsuario } : u))
    if (!siguientes.some(adminActivo)) throw new ReglaNegocioError('Debe quedar al menos un administrador activo.')
    usuarios = siguientes
  },
}
