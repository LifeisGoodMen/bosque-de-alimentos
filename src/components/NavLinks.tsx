import Link from 'next/link'

export function NavLinks({ showTasks, showAdmin }: { showTasks: boolean; showAdmin: boolean }) {
    // Tarjeta de navegación: marfil, borde nítido, 56 px de alto, flecha que se mueve al pasar/tocar
    const item =
        'group flex min-h-14 items-center gap-3 rounded-2xl border border-line bg-ivory px-4 text-lg font-semibold text-ink shadow-sm ' +
        'hover:border-forest hover:bg-white active:bg-stone-100'
    const arrow = 'ml-auto text-2xl text-bark transition-transform group-hover:translate-x-0.5'
    const icon = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-straw-2 text-xl'
    return (
        <nav aria-label="Secciones" className="space-y-3">
            <Link href="/mapa" className={item}>
                <span className={icon} aria-hidden>🗺️</span> Mapa del bosque <span className={arrow} aria-hidden>›</span>
            </Link>
            <Link href="/noticias" className={item}>
                <span className={icon} aria-hidden>📰</span> Novedades <span className={arrow} aria-hidden>›</span>
            </Link>
            <Link href="/comentarios" className={item}>
                <span className={icon} aria-hidden>💬</span> Nuestros visitantes dicen <span className={arrow} aria-hidden>›</span>
            </Link>
            {showTasks && (
                <Link href="/tareas" className={item}>
                    <span className={icon} aria-hidden>📋</span> Tareas <span className={arrow} aria-hidden>›</span>
                </Link>
            )}
            {showAdmin && (
                <Link href="/admin/users" className={item}>
                    <span className={icon} aria-hidden>⚙️</span> Administrar usuarios <span className={arrow} aria-hidden>›</span>
                </Link>
            )}
        </nav>
    )
}
