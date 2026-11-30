import { useEffect, useState } from 'react'

type RequestState<T> = { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error'; error: unknown }

export function useRequest<T>(request: () => Promise<T>, revision = 0) {
  const [state, setState] = useState<RequestState<T>>({ status: 'loading' })

  useEffect(() => {
    let current = true
    setState({ status: 'loading' })
    void request().then(
      (data) => { if (current) setState({ status: 'ready', data }) },
      (error: unknown) => { if (current) setState({ status: 'error', error }) },
    )
    return () => { current = false }
  }, [request, revision])

  return state
}
