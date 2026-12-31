import { useEffect, useState } from 'react'

type Result<T> =
  | { status: 'loading'; data?: undefined }
  | { status: 'ready'; data: T }
  /** The site has no such file. */
  | { status: 'missing'; data?: undefined }
  | { status: 'failed'; data?: undefined }

const LOADING = { status: 'loading' } as const

async function load<T>(path: string, signal: AbortSignal): Promise<Result<T>> {
  const response = await fetch(path, { signal })
  if (response.status === 404) return { status: 'missing' }
  if (!response.ok) throw new Error(`${path} did not load: ${response.status}`)
  return { status: 'ready', data: (await response.json()) as T }
}

/** Loads a generated data file; without a path it waits. `retry` requests the file again. */
export function useData<T>(path: string | undefined) {
  const [attempt, setAttempt] = useState(0)
  const request = `${attempt} ${path}`
  const [answer, setAnswer] = useState<{ request: string; result: Result<T> }>()

  useEffect(() => {
    if (path === undefined) return
    const controller = new AbortController()
    load<T>(path, controller.signal)
      .catch((error: unknown): Result<T> => {
        if (!controller.signal.aborted) console.error(error)
        return { status: 'failed' }
      })
      .then((result) => {
        if (!controller.signal.aborted) setAnswer({ request, result })
      })
    return () => controller.abort()
  }, [path, request])

  // The answer to an earlier request says nothing about this one.
  const result: Result<T> = answer?.request === request ? answer.result : LOADING
  return { ...result, retry: () => setAttempt((count) => count + 1) }
}
