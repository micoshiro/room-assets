import type { AuthUser, LoginInput, RegisterInput } from '@/types/domain'
import { http } from './http'

export async function loginAccount(input: LoginInput): Promise<AuthUser> {
  const { data } = await http.post<AuthUser>('/auth/login', input)
  return data
}

export async function registerAccount(input: RegisterInput): Promise<AuthUser> {
  const { data } = await http.post<AuthUser>('/auth/register', input)
  return data
}
