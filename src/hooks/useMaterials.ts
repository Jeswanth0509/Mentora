import { useCallback, useEffect, useState } from 'react'
import { listMaterials } from '../api/materials'
import type { Material } from '../types'

export type LoadState = 'loading' | 'ready' | 'error'

export function useMaterials() {
  const [materials, setMaterials] = useState<Material[]>([])
  const [state, setState] = useState<LoadState>('loading')
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setMaterials(await listMaterials())
      setError(null)
      setState('ready')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load your materials.')
      setState('error')
    }
  }, [])

  // Used by retry buttons and after changes; the first load happens on mount below.
  const reload = useCallback(() => {
    setState('loading')
    return load()
  }, [load])

  useEffect(() => {
    let cancelled = false
    listMaterials()
      .then((list) => {
        if (cancelled) return
        setMaterials(list)
        setState('ready')
      })
      .catch((e: unknown) => {
        if (cancelled) return
        setError(e instanceof Error ? e.message : 'Could not load your materials.')
        setState('error')
      })
    return () => {
      cancelled = true
    }
  }, [])

  return { materials, state, error, reload }
}
