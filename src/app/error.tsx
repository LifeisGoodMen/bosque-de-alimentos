'use client'

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
    return (
        <div className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-lg font-medium">Algo salió mal</p>
            <p className="text-sm text-stone-500">Probá de nuevo. Si sigue pasando, avisá a quien administra el sitio.</p>
            <button onClick={reset} className="min-h-11 rounded-lg bg-emerald-700 px-5 text-white">Reintentar</button>
        </div>
    )
}