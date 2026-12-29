import axios from 'axios'
import { API_URL } from '@/config/env'
import type { ApiProblem } from '@/types/domain'

export const http = axios.create({
  baseURL: API_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
})

export function getApiProblem(error: unknown): ApiProblem | null {
  if (!axios.isAxiosError(error)) return null
  const data: unknown = error.response?.data
  if (!data || typeof data !== 'object') return null
  return data as ApiProblem
}

export function getApiErrorMessage(error: unknown, fallback = 'Не удалось выполнить запрос'): string {
  const problem = getApiProblem(error)
  if (problem?.detail) return problem.detail
  if (problem?.title) return problem.title
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') return 'Сервер не ответил вовремя. Попробуйте ещё раз.'
    if (!error.response) return 'Нет связи с сервером. Проверьте, что backend запущен.'
    return error.message
  }
  if (error instanceof Error) return error.message
  return fallback
}
