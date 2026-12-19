import { redirect } from 'next/navigation'
import { getStaff } from '@/lib/session'

export default async function Home() {
  const staff = await getStaff()
  redirect(staff ? '/dashboard' : '/sign-in')
}
