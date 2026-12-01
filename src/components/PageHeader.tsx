import Link from 'next/link'

type Section = 'mapa' | 'tareas' | 'noticias' | 'comentarios'

/**
 * Barra de navegación común a Mapa, Tareas y Comentarios.
 * Solo muestra "Tareas" si el usuario tiene permiso (showTasks).
 * En el celular se desliza horizontalmente si no entra todo.
 */
export function PageHeader({
    current, showTasks, width = 'max-w-2xl', compact = false,
}: {
    current: Section
    showTasks: boolean
    width?: string
    compact?: boolean
}) {
    const chip = (active: boolean) =>
        `flex ${compact ? 'min-h-10' : 'min-h-11'} shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-semibold ` +
        (active ? 'border-forest bg-forest text-white' : 'border-line bg-ivory text-ink hover:border-forest')

    const items: { key: Section; href: string; label: string }[] = [
        { key: 'mapa', href: '/mapa', label: '🗺️ Mapa' },
        ...(showTasks ? [{ key: 'tareas' as const, href: '/tareas', label: '📋 Tareas' }] : []),
        { key: 'noticias', href: '/noticias', label: '📰 Noticias' },
        { key: 'comentarios', href: '/comentarios', label: '💬 Comentarios' },
    ]

    return (
        <header className={`mx-auto flex w-full ${width} items-center gap-2 overflow-x-auto`}>
            <Link href="/" className={chip(false)} aria-label="Inicio">
                🌳 <span className="hidden sm:inline">Inicio</span>
            </Link>
            <nav aria-label="Secciones" className="flex gap-2">
                {items.map((i) => (
                    <Link key={i.key} href={i.href} className={chip(i.key === current)}
                        aria-current={i.key === current ? 'page' : undefined}>
                        {i.label}
                    </Link>
                ))}
            </nav>
        </header>
    )
}
