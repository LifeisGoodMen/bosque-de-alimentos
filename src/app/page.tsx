import Link from 'next/link'
import { getCurrentProfile, taskAccess } from '@/lib/auth'
import { NavLinks } from '@/components/NavLinks'

export default async function Home() {
  const profile = await getCurrentProfile()
  const access = await taskAccess()

  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-8">
      <h1 className="text-3xl font-semibold">🌳 Bosque de Alimentos</h1>
      <NavLinks showTasks={access.view} showAdmin={profile?.role === 'admin'} />

      {profile ? (
        <div className="space-y-2 border-t pt-4 text-sm">
          <p>
            Hola, <b>{profile.full_name ?? profile.email}</b> · rol: <code>{profile.role}</code>
          </p>
          <form action="/auth/signout" method="post">
            <button className="min-h-11 underline">Salir</button>
          </form>
        </div>
      ) : (
        <Link href="/login" className="flex min-h-11 items-center text-sm underline">Ingresar con Google</Link>
      )}
    </main>
  )
}