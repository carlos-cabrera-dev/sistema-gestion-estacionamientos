import { useState, type SubmitEvent } from 'react'
import { ReglaNegocioError } from '../services/errores'
import { ESTADOS_USUARIO, ROLES, type DatosUsuario, type EstadoUsuario, type Rol, type Usuario } from '../types/usuario'
import SelectField from './SelectField'
import TextField from './TextField'
import { primario, secundario, tarjeta } from './ui'

type Props = {
  cuenta?: Usuario
  onGuardar: (datos: DatosUsuario) => Promise<void>
  onCancelar: () => void
}

export default function UsuarioForm({ cuenta, onGuardar, onCancelar }: Props) {
  const [nombre, setNombre] = useState(cuenta?.nombre ?? '')
  const [usuario, setUsuario] = useState(cuenta?.usuario ?? '')
  const [rol, setRol] = useState<Rol | ''>(cuenta?.rol ?? '')
  const [estado, setEstado] = useState<EstadoUsuario>(cuenta?.estado ?? 'Activo')
  const [errores, setErrores] = useState<{ nombre?: string; usuario?: string; rol?: string }>({})
  const [error, setError] = useState('')

  function limpiar() {
    setErrores({})
    setError('')
  }

  async function enviar(nuevoEstado: EstadoUsuario) {
    const nuevos = {
      nombre: nombre.trim() ? undefined : 'Ingrese el nombre completo.',
      usuario: /^[A-Za-z0-9._-]{3,}$/.test(usuario.trim()) ? undefined : 'Mínimo 3 caracteres, sin espacios ni tildes.',
      rol: rol ? undefined : 'Asigne un rol.',
    }
    setErrores(nuevos)
    if (nuevos.nombre || nuevos.usuario || !rol) return
    try {
      await onGuardar({ nombre: nombre.trim(), usuario: usuario.trim(), rol, estado: nuevoEstado })
    } catch (e) {
      setError(e instanceof ReglaNegocioError ? e.message : 'No se pudo guardar. Intente nuevamente.')
    }
  }

  function cambiarEstado(nuevo: EstadoUsuario, accion: string) {
    if (window.confirm(`¿${accion} la cuenta ${usuario}?`)) void enviar(nuevo)
  }

  return (
    <form noValidate className={tarjeta} onSubmit={(e: SubmitEvent) => { e.preventDefault(); void enviar(estado) }}>
      <h2 className="mb-3 font-semibold">{cuenta ? 'Actualizar cuenta' : 'Crear cuenta'}</h2>
      <div className="space-y-3">
        <TextField id="nombre" label="Nombre completo" value={nombre} error={errores.nombre} onChange={(e) => { setNombre(e.target.value); limpiar() }} />
        <TextField id="usuario" label="Usuario" autoComplete="off" value={usuario} error={errores.usuario} onChange={(e) => { setUsuario(e.target.value); limpiar() }} />
        <SelectField id="rol" label="Rol" value={rol} error={errores.rol} onChange={(e) => { setRol(e.target.value as Rol); limpiar() }}>
          <option value="">Seleccione…</option>
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </SelectField>
        <SelectField id="estado-cuenta" label="Estado" value={estado} onChange={(e) => { setEstado(e.target.value as EstadoUsuario); limpiar() }}>
          {ESTADOS_USUARIO.map((x) => <option key={x}>{x}</option>)}
        </SelectField>
      </div>
      {error && <p role="alert" className="mt-3 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="submit" className={primario}>{cuenta ? 'Guardar cambios' : 'Crear usuario'}</button>
        {cuenta && cuenta.estado !== 'Bloqueado' && <button type="button" className={secundario} onClick={() => cambiarEstado('Bloqueado', 'Bloquear')}>Bloquear cuenta</button>}
        {cuenta && cuenta.estado !== 'Desactivado' && <button type="button" className={secundario} onClick={() => cambiarEstado('Desactivado', 'Desactivar')}>Desactivar cuenta</button>}
        {cuenta && cuenta.estado !== 'Activo' && <button type="button" className={secundario} onClick={() => cambiarEstado('Activo', 'Activar')}>Activar cuenta</button>}
        <button type="button" className={secundario} onClick={onCancelar}>Cancelar</button>
      </div>
      <p className="mt-3 text-xs text-slate-500">Solo Administración gestiona cuentas.</p>
    </form>
  )
}
