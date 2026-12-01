import Link from 'next/link'

/** Paginación con links (funciona sin JavaScript y se puede compartir la URL). */
export function Pagination({ page, totalPages }: { page: number; totalPages: number }) {
    if (totalPages <= 1) return null
    const href = (n: number) => (n <= 1 ? '/noticias' : `/noticias?pagina=${n}`)
    return (
        <nav aria-label="Páginas de noticias" className="flex items-center justify-between gap-3 pb-8">
            {page > 1 ? (
                <Link href={href(page - 1)} className="btn">‹ Más nuevas</Link>
            ) : <span className="btn pointer-events-none opacity-40" aria-hidden>‹ Más nuevas</span>}
            <span className="text-sm font-medium text-bark">Página {page} de {totalPages}</span>
            {page < totalPages ? (
                <Link href={href(page + 1)} className="btn">Más antiguas ›</Link>
            ) : <span className="btn pointer-events-none opacity-40" aria-hidden>Más antiguas ›</span>}
        </nav>
    )
}
