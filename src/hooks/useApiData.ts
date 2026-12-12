import { useCallback, useEffect, useState } from 'react'

export type LoadState = 'loading' | 'ready' | 'error'

/** Loads data once on mount and again when reload() is called. `fetcher` must be a stable function. */
export function useApiData<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [state, setState] = useState<LoadState>('loading')
  const [error, setError] = useState<string | null>(null)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetcher()
      .then((d) => {
        if (cancelled) return
        setData(d)
        setError(null)
        setState('ready')
      })
      .catch((e: unknown) => {
        if (cancelled) return
        setError(e instanceof Error ? e.message : 'Something went wrong.')
        setState('error')
      })
    return () => {
      cancelled = true
    }
  }, [fetcher, nonce])

  const reload = useCallback(() => {
    setState('loading')
    setNonce((n) => n + 1)
  }, [])

  return { data, state, error, reload }
}
