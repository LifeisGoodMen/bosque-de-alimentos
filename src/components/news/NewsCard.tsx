'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { deleteNews } from '@/lib/news/actions'
import { NEWS_AUTHOR } from '@/lib/news/constants'
import { formatNewsDate } from '@/lib/news/format'
import type { NewsPost } from '@/types/news'

export function NewsCard({ post, canDelete, detail = false }: { post: NewsPost; canDelete: boolean; detail?: boolean }) {
    const router = useRouter()
    const [pending, start] = useTransition()
    const [err, setErr] = useState<string | null>(null)

    const remove = () => {
        if (!confirm('¿Eliminar esta noticia? También se borrarán sus comentarios y respuestas.')) return
        start(async () => {
            const res = await deleteNews(post.id)
            setErr(res.error ?? null)
            if (res.ok && detail) router.push('/noticias')   // la noticia ya no existe
        })
    }

    const n = post.comment_count

    return (
        <article className={`space-y-3 rounded-2xl border border-line bg-ivory p-4 shadow-sm ${pending ? 'opacity-60' : ''}`}>
            <header className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest text-xl" aria-hidden>🌳</div>
                <div className="min-w-0">
                    <p className="font-semibold text-ink">{NEWS_AUTHOR}</p>
                    <time dateTime={post.created_at} className="text-sm text-stone-500">{formatNewsDate(post.created_at)}</time>
                </div>
            </header>

            {post.title && <h2 className="font-display text-xl font-semibold leading-snug">{post.title}</h2>}
            <p className="whitespace-pre-wrap break-words text-base text-ink">{post.body}</p>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <span className="text-sm font-medium text-bark">
                    💬 {n === 0 ? 'Sin comentarios aún' : n === 1 ? '1 comentario' : `${n} comentarios`}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                    {canDelete && (
                        <button onClick={remove} disabled={pending} className="btn btn-danger text-sm">🗑 Eliminar</button>
                    )}
                    {!detail && (
                        <Link href={`/noticias/${post.id}`} className="btn text-sm text-forest">Ver y comentar ›</Link>
                    )}
                </div>
            </footer>
            {err && <p className="text-sm text-red-600">{err}</p>}
        </article>
    )
}
