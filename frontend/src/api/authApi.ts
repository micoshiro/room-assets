import type { AuthUser, LoginInput } from '@/types/domain'
import { http } from './http'

export async function loginAccount(input: LoginInput): Promise<AuthUser> {
  const { data } = await http.post<AuthUser>('/auth/login', input)
  return data
}
