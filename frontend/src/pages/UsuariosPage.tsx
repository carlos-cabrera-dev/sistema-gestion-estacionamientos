import { useEffect, useState } from 'react'
import UsuarioForm from '../components/UsuarioForm'
import { control, primario, secundario, tarjeta } from '../components/ui'
import { usuariosService } from '../services/usuariosService'
import type { DatosUsuario, Usuario } from '../types/usuario'

export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [formulario, setFormulario] = useState<Usuario | 'nuevo' | null>(null)
  const [mensaje, setMensaje] = useState('')
  const [errorCarga, setErrorCarga] = useState('')

  async function cargar() {
    try {
      setUsuarios(await usuariosService.listar())
    } catch {
      setErrorCarga('No se pudieron consultar los usuarios.')
    }
  }

  useEffect(() => { void cargar() }, [])

  const texto = busqueda.trim().toLowerCase()
  const visibles = usuarios.filter((u) => `${u.usuario} ${u.nombre} ${u.rol} ${u.estado}`.toLowerCase().includes(texto))

  async function guardar(datos: DatosUsuario) {
    await usuariosService.guardar(datos, formulario && formulario !== 'nuevo' ? formulario.idUsuario : undefined)
    await cargar()
    setMensaje(`Cuenta ${datos.usuario} guardada (${datos.estado}).`)
    setFormulario(null)
  }

  function abrir(destino: Usuario | 'nuevo') {
    setMensaje('')
    setFormulario(destino)
  }

  return (
    <>
      <p role="status" className="mb-3 rounded-md bg-green-50 p-3 text-sm text-green-800 empty:hidden">{mensaje}</p>
      <div className={`grid items-start gap-4 ${formulario ? 'lg:grid-cols-[3fr_2fr]' : ''}`}>
        <section className={`${tarjeta} min-w-0`}>
          <h2 className="mb-3 font-semibold">Usuarios registrados</h2>
          <input aria-label="Buscar usuario" placeholder="Buscar por usuario, nombre, rol o estado" className={`mb-3 ${control}`} value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          {errorCarga && <p role="alert" className="mb-2 text-sm text-red-700">{errorCarga}</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100">
                <tr>{['Usuario', 'Nombre', 'Rol', 'Estado', 'Acción'].map((t) => <th key={t} className="px-2 py-2.5">{t}</th>)}</tr>
              </thead>
              <tbody>
                {visibles.map((u) => (
                  <tr key={u.idUsuario} className="border-b border-slate-100 even:bg-slate-50">
                    <td className="px-2 py-3 font-medium">{u.usuario}</td>
                    <td className="px-2">{u.nombre}</td>
                    <td className="px-2">{u.rol}</td>
                    <td className="px-2">{u.estado}</td>
                    <td className="px-2"><button type="button" aria-label={`Editar usuario ${u.usuario}`} onClick={() => abrir(u)} className={secundario}>Editar</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!errorCarga && visibles.length === 0 && <p className="py-4 text-center text-sm text-slate-600">No hay usuarios que mostrar.</p>}
          <button type="button" onClick={() => abrir('nuevo')} className={`mt-3 ${primario}`}>Nuevo usuario</button>
        </section>
        {formulario && (
          <UsuarioForm key={formulario === 'nuevo' ? 'nuevo' : formulario.idUsuario} cuenta={formulario === 'nuevo' ? undefined : formulario} onGuardar={guardar} onCancelar={() => setFormulario(null)} />
        )}
      </div>
    </>
  )
}
