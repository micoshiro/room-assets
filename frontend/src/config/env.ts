export const APP_TITLE = import.meta.env.VITE_APP_TITLE ?? 'Room & Assets'
export const API_URL = import.meta.env.VITE_API_URL ?? '/api'
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true'

export function getApiRootUrl(): string {
  if (/^https?:\/\//i.test(API_URL)) {
    return API_URL.replace(/\/api\/?$/i, '').replace(/\/$/, '')
  }

  return window.location.origin
}

export function getDocsUrl(): string {
  return `${getApiRootUrl()}/docs`
}
