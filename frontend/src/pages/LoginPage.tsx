import { useRef, useState, type FormEvent } from 'react'
import fondoParqueo from '../assets/fondo-parqueo.jpg'
import TextField from '../components/TextField'
import logo from '../assets/logo.png'

export type Credentials = { username: string; password: string }

type LoginPageProps = {
  /** Punto de integración con el servicio de autenticación, cuando exista. */
  onLogin?: (credentials: Credentials) => Promise<void>
}

type Errors = Partial<Record<keyof Credentials, string>>

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [message, setMessage] = useState('')
  const [supportMessage, setSupportMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const usernameRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    const nextErrors: Errors = {}
    if (!username.trim()) nextErrors.username = 'Ingrese su usuario.'
    if (!password) nextErrors.password = 'Ingrese su contraseña.'
    setErrors(nextErrors)
    if (nextErrors.username) return usernameRef.current?.focus()
    if (nextErrors.password) return passwordRef.current?.focus()

    if (!onLogin) {
      setMessage('El inicio de sesión todavía no está disponible: falta conectar el servicio de autenticación.')
      return
    }
    setSubmitting(true)
    try {
      await onLogin({ username: username.trim(), password })
    } catch {
      setMessage('No se pudo iniciar sesión. Intente nuevamente.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 bg-cover bg-center" style={{ backgroundImage: `url("${fondoParqueo}")` }}>
      <main className="mx-auto my-0 flex min-h-screen w-full max-w-md flex-col justify-center gap-4 rounded-none bg-transparent px-4 py-8 shadow-none">
        <section className="rounded-xl bg-white p-6 shadow-lg shadow-slate-900/10 sm:p-8">
          <header className="mb-6 text-center">
            {/* Espacio reservado para el logotipo del sistema */}
            <img src={logo} alt="Logotipo del sistema de parqueo" className="mx-auto mb-4 h-32 w-32 object-contain" />
            <h1 className="text-2xl font-bold text-slate-900">Sistema de Gestión de Parqueo</h1>
            <p className="mt-2 text-sm text-slate-600">Por favor, ingrese sus credenciales para continuar</p>
          </header>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <TextField
              ref={usernameRef}
              id="username"
              name="username"
              label="Usuario"
              autoComplete="username"
              value={username}
              error={errors.username}
              disabled={submitting}
              onChange={(event) => {
                setUsername(event.target.value)
                setErrors((current) => ({ ...current, username: undefined }))
                setMessage('')
              }}
            />
            <TextField
              ref={passwordRef}
              id="password"
              name="password"
              label="Contraseña"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              error={errors.password}
              disabled={submitting}
              onChange={(event) => {
                setPassword(event.target.value)
                setErrors((current) => ({ ...current, password: undefined }))
                setMessage('')
              }}
              action={
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-controls="password"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="bg-transparent px-2 py-1.5 text-sm font-medium text-sky-800 hover:bg-sky-50"
                >
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              }
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 text-sm font-semibold tracking-wide transition hover:bg-sky-900 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
            >
              {submitting ? 'INGRESANDO…' : 'INICIAR SESIÓN'}
            </button>
            <p role="alert" className="text-center text-sm text-amber-800 empty:hidden">{message}</p>
          </form>

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => setSupportMessage('El canal de soporte todavía no está definido.')}
              className="bg-transparent p-1 text-sm text-sky-800 underline hover:text-sky-950"
            >
              ¿Olvidó su contraseña? (Soporte)
            </button>
            <p role="status" className="mt-1 text-sm text-slate-600">{supportMessage}</p>
          </div>
        </section>
      </main>
    </div>
  )
}
