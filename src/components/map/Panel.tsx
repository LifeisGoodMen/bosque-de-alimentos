export function Panel({
    title, onClose, children, footer,
}: {
    title: string
    onClose: () => void
    children: React.ReactNode
    footer?: React.ReactNode
}) {
    return (
        <aside
            data-no-zoom
            className="absolute inset-x-0 bottom-0 z-10 flex max-h-[55%] flex-col rounded-t-2xl border bg-white text-stone-900 shadow-lg sm:inset-x-auto sm:bottom-auto sm:right-16 sm:top-3 sm:max-h-[calc(100%-1.5rem)] sm:w-80 sm:rounded-xl"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
        >
            <div className="flex items-center justify-between border-b pl-3">
                <b>{title}</b>
                <button onClick={onClose} className="h-11 w-11 text-stone-500" aria-label="Cerrar">✕</button>
            </div>
            <div className="min-h-0 space-y-3 overflow-y-auto p-3">{children}</div>
            {footer && (
                <div className="space-y-2 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>
            )}
        </aside>
    )
}