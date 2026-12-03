import Link from 'next/link'

/** Paginación con links (funciona sin JavaScript y se puede compartir la URL). */
export function Pagination({
    page, totalPages, basePath = '/noticias', prevLabel = '‹ Más nuevas', nextLabel = 'Más antiguas ›', label = 'Páginas de noticias',
}: {
    page: number; totalPages: number
    basePath?: string; prevLabel?: string; nextLabel?: string; label?: string
}) {
    if (totalPages <= 1) return null
    const href = (n: number) => (n <= 1 ? basePath : `${basePath}?pagina=${n}`)
    return (
        <nav aria-label={label} className="flex items-center justify-between gap-3 pb-8">
            {page > 1 ? (
                <Link href={href(page - 1)} className="btn">{prevLabel}</Link>
            ) : <span className="btn pointer-events-none opacity-40" aria-hidden>{prevLabel}</span>}
            <span className="text-sm font-medium text-bark">Página {page} de {totalPages}</span>
            {page < totalPages ? (
                <Link href={href(page + 1)} className="btn">{nextLabel}</Link>
            ) : <span className="btn pointer-events-none opacity-40" aria-hidden>{nextLabel}</span>}
        </nav>
    )
}
