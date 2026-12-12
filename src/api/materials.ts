import type { Material, MaterialDetail } from '../types'
import { ApiError, UNREACHABLE, request } from './client'

export { ApiError }

export const listMaterials = () => request<Material[]>('/api/materials')
export const getMaterial = (id: string) => request<MaterialDetail>(`/api/materials/${encodeURIComponent(id)}`)
export const deleteMaterial = (id: string) => request<{ id: string; deleted: true }>(`/api/materials/${encodeURIComponent(id)}`, { method: 'DELETE' })
export const saveTextMaterial = (title: string, content: string) =>
  request<Material>('/api/materials/text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, content }),
  })

/** Uses XMLHttpRequest because fetch cannot report upload progress. */
export function uploadPdf(file: File, onProgress: (percent: number) => void): Promise<Material> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/materials/upload')
    xhr.responseType = 'json'
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100))
    xhr.onerror = () => reject(new ApiError(UNREACHABLE, 'NETWORK', 0))
    xhr.onload = () => {
      const b = xhr.response as { data?: Material; error?: { code: string; message: string } } | null
      if (xhr.status >= 200 && xhr.status < 300 && b?.data) resolve(b.data)
      else if (b?.error) reject(new ApiError(b.error.message, b.error.code, xhr.status))
      else reject(new ApiError(xhr.status >= 500 ? UNREACHABLE : 'The server sent an unexpected response.', 'BAD_RESPONSE', xhr.status))
    }
    const form = new FormData()
    form.append('file', file)
    xhr.send(form)
  })
}
