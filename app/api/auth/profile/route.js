import { error } from '@/lib/server/response'

export async function POST() {
  return error('Public sign up is disabled. Ask your admin to create your account.', 403)
}
