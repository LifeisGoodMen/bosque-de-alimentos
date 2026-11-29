import Link from 'next/link'

export default function NotFound() {
    return (
        <div className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-lg font-medium">Página no encontrada</p>
            <Link href="/" className="min-h-11 rounded-lg bg-emerald-700 px-5 py-2.5 text-white">Volver al inicio</Link>
        </div>
    )
}