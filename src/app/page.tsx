import Link from 'next/link'
import { getCurrentProfile, hasUserManagement, taskAccess } from '@/lib/auth'
import { NavLinks } from '@/components/NavLinks'

export default async function Home() {
  const profile = await getCurrentProfile()
  const access = await taskAccess()
  const name = profile ? (profile.full_name ?? profile.email).split(' ')[0] : null

  return (
    <main className="mx-auto w-full max-w-md space-y-6 px-4 pb-10 pt-4">
      {/* Barra de sesión: discreta, arriba */}
      <div className="flex min-h-11 items-center justify-end gap-3 text-sm">
        {profile ? (
          <>
            <span className="truncate text-stone-600">Hola, <b className="text-ink">{name}</b></span>
            <form action="/auth/signout" method="post">
              <button className="min-h-11 px-1 font-semibold text-forest underline">Salir</button>
            </form>
          </>
        ) : (
          <Link href="/login" className="flex min-h-11 items-center rounded-full border border-forest px-4 font-semibold text-forest hover:bg-emerald-50">
            Ingresar con Google
          </Link>
        )}
      </div>

      <header className="space-y-2 text-center">
        <p className="text-5xl" aria-hidden>🌳</p>
        <h1 className="text-balance text-3xl font-semibold leading-tight sm:text-4xl">Bosque de Alimentos</h1>
        <p className="text-sm font-semibold uppercase tracking-wider text-bark">Agroecología · Agroforestería</p>
      </header>

      <NavLinks showTasks={access.view} showAdmin={hasUserManagement(profile)} />

      <footer className="flex justify-center gap-6 pt-2 text-sm text-stone-600">
        <Link href="/privacidad" className="flex min-h-11 items-center underline hover:text-forest">
          Privacidad
        </Link>
        <Link href="/terminos" className="flex min-h-11 items-center underline hover:text-forest">
          Términos
        </Link>
      </footer>
    </main>
  )
}
