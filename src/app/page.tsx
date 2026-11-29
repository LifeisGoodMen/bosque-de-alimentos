import Link from 'next/link'
import { getCurrentProfile, taskAccess } from '@/lib/auth'

export default async function Home() {
  const profile = await getCurrentProfile()
  const access = await taskAccess()
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-8">
      <h1 className="text-3xl font-semibold">🌳 Bosque de Alimentos</h1>
      <Link className="underline" href="/mapa">Ver mapa del bosque</Link>
      {access.view && <div><Link className="underline" href="/tareas">Tareas</Link></div>}
      {profile ? (
        <>
          <p>
            Hola, <b>{profile.full_name ?? profile.email}</b> · rol: <code>{profile.role}</code>
          </p>
          <div className="flex gap-3">
            {profile.role === 'admin' && (
              <Link className="underline" href="/admin/users">Administrar usuarios</Link>
            )}
            <form action="/auth/signout" method="post">
              <button className="underline">Salir</button>
            </form>
          </div>
        </>
      ) : (
        <div>
          <Link className="underline" href="/login">Ingresar con Google</Link>
        </div>
      )}
    </main>
  )
}