'use client'

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
    return (
        <div className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-4xl" aria-hidden>🥀</p>
            <p className="font-display text-2xl font-semibold text-forest">Algo salió mal</p>
            <p className="text-base text-stone-600">Probá de nuevo. Si sigue pasando, avisá a quien administra el sitio.</p>
            <button onClick={reset} className="min-h-12 rounded-xl bg-forest px-6 text-base font-semibold text-white hover:bg-emerald-800">
                Reintentar
            </button>
        </div>
    )
}
