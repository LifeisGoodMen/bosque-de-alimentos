'use client'
import { useState } from 'react'

export function Panel({
    title, onClose, children, footer,
}: {
    title: string
    onClose: () => void
    children: React.ReactNode
    footer?: React.ReactNode
}) {
    // Minimizado (solo celular): queda el título y los botones de abajo, y el mapa se ve casi entero
    const [min, setMin] = useState(false)

    return (
        <aside
            data-no-zoom
            className="absolute inset-x-0 bottom-0 z-10 flex max-h-[55%] flex-col rounded-t-3xl border border-line bg-ivory text-ink shadow-[0_-8px_24px_rgba(42,36,30,0.2)] sm:inset-x-auto sm:bottom-auto sm:right-16 sm:top-3 sm:max-h-[calc(100%-1.5rem)] sm:w-80 sm:rounded-2xl sm:shadow-xl"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
        >
            <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-line sm:hidden" aria-hidden />
            <div className="flex items-center justify-between border-b border-line pl-4">
                <h2 className="font-display text-lg font-semibold">{title}</h2>
                <div className="flex">
                    <button onClick={() => setMin((m) => !m)} className="h-11 w-11 text-xl text-stone-500 hover:text-ink sm:hidden"
                        aria-label={min ? 'Expandir panel' : 'Minimizar panel'} aria-expanded={!min}>
                        {min ? '▴' : '▾'}
                    </button>
                    <button onClick={onClose} className="h-11 w-11 text-xl text-stone-500 hover:text-ink" aria-label="Cerrar">✕</button>
                </div>
            </div>
            <div className={`min-h-0 space-y-3 overflow-y-auto p-4 ${min ? 'hidden sm:block' : ''}`}>{children}</div>
            {footer && (
                <div className="space-y-2 border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>
            )}
        </aside>
    )
}
