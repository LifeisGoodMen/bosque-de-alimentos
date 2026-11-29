export default function Loading() {
    return (
        <div className="flex min-h-dvh items-center justify-center text-bark" role="status" aria-live="polite">
            <span className="animate-pulse text-lg font-medium">🌱 Cargando…</span>
        </div>
    )
}
