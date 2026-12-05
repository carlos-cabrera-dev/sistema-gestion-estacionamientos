export async function api(path: string, token: string, options: RequestInit = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options.headers },
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message = Array.isArray(data.detail)
      ? data.detail.map((item: { msg: string }) => item.msg).join('. ')
      : typeof data.detail === 'string' ? data.detail : 'No se pudo completar la operación'
    throw new Error(message)
  }
  return data
}

export const money = (value: string | number) => new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(Number(value))
export const localDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(new Date())
export const dateTime = (value: string | null) => value ? new Intl.DateTimeFormat('es-EC', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Guayaquil' }).format(new Date(value)) : 'En curso'
