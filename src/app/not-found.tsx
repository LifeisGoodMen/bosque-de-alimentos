import Link from 'next/link'

export default function NotFound() {
    return (
        <div className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-4xl" aria-hidden>🍂</p>
            <p className="font-display text-2xl font-semibold text-forest">Página no encontrada</p>
            <Link href="/" className="flex min-h-12 items-center rounded-xl bg-forest px-6 text-base font-semibold text-white hover:bg-emerald-800">
                Volver al inicio
            </Link>
        </div>
    )
}
