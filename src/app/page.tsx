import Link from 'next/link'
import { getCurrentProfile, hasUserManagement, taskAccess } from '@/lib/auth'
import { NavLinks } from '@/components/NavLinks'

export default async function Home() {
  const profile = await getCurrentProfile()
  const access = await taskAccess()

  return (
    <main className="mx-auto w-full max-w-md space-y-6 px-4 py-8">
      <header className="space-y-1">
        <p className="text-sm font-semibold uppercase tracking-wider text-bark">Agroecología · Agroforestería</p>
        <h1 className="text-4xl font-semibold leading-tight">🌳 Bosque de Alimentos</h1>
      </header>

      <NavLinks showTasks={access.view} showAdmin={hasUserManagement(profile)} />

      {profile ? (
        <section className="space-y-3 rounded-2xl border border-line bg-ivory p-4 text-sm shadow-sm">
          <p className="text-ink">
            Hola, <b>{profile.full_name ?? profile.email}</b>
          </p>
          <p>
            <span className="rounded-full bg-straw-2 px-2.5 py-0.5 text-xs font-semibold text-bark">
              Rol: {profile.role}
            </span>
          </p>
          <form action="/auth/signout" method="post">
            <button className="min-h-11 rounded-lg border border-line bg-white px-4 font-medium text-ink hover:border-forest">
              Salir
            </button>
          </form>
        </section>
      ) : (
        <Link
          href="/login"
          className="flex min-h-12 items-center justify-center rounded-xl bg-forest px-5 text-base font-semibold text-white hover:bg-emerald-800"
        >
          Ingresar con Google
        </Link>
      )}
    </main>
  )
}
