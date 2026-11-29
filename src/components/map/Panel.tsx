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
            className="absolute right-16 top-3 z-10 flex max-h-[calc(100%-1.5rem)] w-80 flex-col rounded-xl border bg-white text-stone-900 shadow-lg"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
        >
            <div className="flex items-center justify-between border-b p-3">
                <b>{title}</b>
                <button onClick={onClose} className="text-stone-500">✕</button>
            </div>
            <div className="space-y-3 overflow-y-auto p-3">{children}</div>
            {footer && <div className="space-y-2 border-t p-3">{footer}</div>}
        </aside>
    )
}