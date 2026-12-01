import { useEffect, useState } from 'react'
import TarifaForm from '../components/TarifaForm'
import { primario, secundario, tarjeta } from '../components/ui'
import { tarifasService } from '../services/tarifasService'
import type { DatosTarifa, Tarifa } from '../types/tarifa'

const fecha = (iso: string) => iso.split('-').reverse().join('/')

export default function TarifasPage() {
  const [tarifas, setTarifas] = useState<Tarifa[]>([])
  const [formulario, setFormulario] = useState<Tarifa | 'nuevo' | null>(null)
  const [mensaje, setMensaje] = useState('')
  const [errorCarga, setErrorCarga] = useState('')

  async function cargar() {
    try {
      setTarifas(await tarifasService.listar())
    } catch {
      setErrorCarga('No se pudieron consultar las tarifas.')
    }
  }

  useEffect(() => { void cargar() }, [])

  async function guardar(datos: DatosTarifa) {
    await tarifasService.guardar(datos, formulario && formulario !== 'nuevo' ? formulario.idTarifa : undefined)
    await cargar()
    setMensaje(`Tarifa de ${datos.categoria} guardada.`)
    setFormulario(null)
  }

  function abrir(destino: Tarifa | 'nuevo') {
    setMensaje('')
    setFormulario(destino)
  }

  return (
    <>
      <p role="status" className="mb-3 rounded-md bg-green-50 p-3 text-sm text-green-800 empty:hidden">{mensaje}</p>
      <div className={`grid items-start gap-4 ${formulario ? 'lg:grid-cols-[3fr_2fr]' : ''}`}>
        <section className={`${tarjeta} min-w-0`}>
          <h2 className="mb-3 font-semibold">Tarifas registradas</h2>
          {errorCarga && <p role="alert" className="mb-2 text-sm text-red-700">{errorCarga}</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100">
                <tr>{['Categoría', 'Tiempo', 'Valor', 'Tolerancia', 'Vigencia', 'Acción'].map((t) => <th key={t} className="px-2 py-2.5">{t}</th>)}</tr>
              </thead>
              <tbody>
                {tarifas.map((t) => (
                  <tr key={t.idTarifa} className="border-b border-slate-100 even:bg-slate-50">
                    <td className="px-2 py-3 font-medium">{t.categoria}</td>
                    <td className="whitespace-nowrap px-2">{t.fraccion} {t.unidad === 'minutos' ? 'min' : 'h'}</td>
                    <td className="whitespace-nowrap px-2">USD {t.valor.toFixed(2).replace('.', ',')}</td>
                    <td className="whitespace-nowrap px-2">{t.toleranciaMinutos} min</td>
                    <td className="px-2">{fecha(t.vigenciaInicio)} – {fecha(t.vigenciaFin)}</td>
                    <td className="px-2"><button type="button" aria-label={`Editar tarifa ${t.categoria} ${fecha(t.vigenciaInicio)}`} onClick={() => abrir(t)} className={secundario}>Editar</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" onClick={() => abrir('nuevo')} className={`mt-3 ${primario}`}>Nueva tarifa</button>
        </section>
        {formulario && (
          <TarifaForm key={formulario === 'nuevo' ? 'nuevo' : formulario.idTarifa} tarifa={formulario === 'nuevo' ? undefined : formulario} onGuardar={guardar} onCancelar={() => setFormulario(null)} />
        )}
      </div>
    </>
  )
}
