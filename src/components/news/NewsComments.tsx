'use client'
import { useState, useTransition } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
    deleteNewsComment, deleteNewsReply, postNewsComment, postNewsReply,
} from '@/lib/news/comment-actions'
import { NEWS_AUTHOR } from '@/lib/news/constants'
import { formatShortDate } from '@/lib/news/format'
import { ProfileNotice } from '@/components/comments/ProfileNotice'
import type { NewsComment } from '@/types/news'

const MAX_COMMENT = 300
const MAX_REPLY = 500

interface Props {
    newsId: string
    comments: NewsComment[]
    userId: string | null   // null = visitante sin sesión
    canManage: boolean      // admin o can_manage_news: responde y modera
}

/** Caja para que el Bosque responda a un comentario. */
function ReplyBox({ newsId, commentId, onDone }: { newsId: string; commentId: string; onDone: () => void }) {
    const [text, setText] = useState('')
    const [err, setErr] = useState<string | null>(null)
    const [pending, start] = useTransition()

    const send = () =>
        start(async () => {
            const res = await postNewsReply(newsId, commentId, text)
            if (res.ok) onDone()
            else setErr(res.error ?? 'Error')
        })

    return (
        <div className="space-y-2 rounded-xl border border-forest bg-paper p-3">
            <p className="text-xs text-bark">Se publicará como <b>“{NEWS_AUTHOR}”</b>.</p>
            <textarea rows={3} maxLength={MAX_REPLY} value={text} onChange={(e) => setText(e.target.value)}
                aria-label="Respuesta" className="field mt-0" />
            <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-stone-500">{text.length}/{MAX_REPLY}</span>
                <div className="flex gap-2">
                    <button onClick={onDone} disabled={pending} className="btn text-sm">Cancelar</button>
                    <button onClick={send} disabled={pending || !text.trim()} className="btn btn-primary text-sm">
                        {pending ? 'Enviando…' : 'Responder'}
                    </button>
                </div>
            </div>
            {err && <p className="text-sm text-red-600">{err}</p>}
        </div>
    )
}

export function NewsComments({ newsId, comments, userId, canManage }: Props) {
    const [text, setText] = useState('')
    const [err, setErr] = useState<string | null>(null)
    const [pending, start] = useTransition()
    const [signing, setSigning] = useState(false)
    const [replyingTo, setReplyingTo] = useState<string | null>(null)

    const signIn = async () => {
        setSigning(true)
        const supabase = createClient()
        await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(`/noticias/${newsId}`)}` },
        })
    }

    const publish = () =>
        start(async () => {
            const res = await postNewsComment(newsId, text)
            if (res.ok) { setText(''); setErr(null) }
            else setErr(res.error ?? 'Error')
        })

    const removeComment = (id: string) => {
        if (!confirm('¿Eliminar este comentario? Si tiene respuesta, también se borra.')) return
        start(async () => setErr((await deleteNewsComment(newsId, id)).error ?? null))
    }
    const removeReply = (id: string) => {
        if (!confirm('¿Eliminar esta respuesta?')) return
        start(async () => setErr((await deleteNewsReply(newsId, id)).error ?? null))
    }

    return (
        <section className="space-y-4" aria-labelledby="consultas">
            <h2 id="consultas" className="font-display text-2xl font-semibold">
                Preguntas y comentarios <span className="text-stone-500">({comments.length})</span>
            </h2>

            {/* Formulario / invitación a iniciar sesión */}
            <div className="rounded-2xl border border-line bg-ivory p-4 shadow-sm">
                {userId ? (
                    <div className="space-y-2">
                        <ProfileNotice />
                        <label className="block text-sm font-semibold">Tu consulta o comentario
                            <textarea rows={3} maxLength={MAX_COMMENT} value={text} onChange={(e) => setText(e.target.value)}
                                placeholder="Escribí tu pregunta o comentario…" className="field" />
                        </label>
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-xs text-stone-500">{text.length}/{MAX_COMMENT}</span>
                            <button onClick={publish} disabled={pending || !text.trim()} className="btn btn-primary px-5">
                                {pending ? 'Publicando…' : 'Publicar'}
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3 text-center">
                        <p className="text-stone-700">Para comentar o consultar, ingresá con tu cuenta de Google. Leer es libre.</p>
                        <ProfileNotice className="text-left" />
                        <button onClick={signIn} disabled={signing} className="btn btn-primary px-5">
                            {signing ? 'Redirigiendo…' : 'Ingresar con Google para comentar'}
                        </button>
                    </div>
                )}
                {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
            </div>

            {/* Lista */}
            {comments.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-stone-400 bg-ivory/60 p-8 text-center text-stone-600">
                    Todavía no hay comentarios. ¡Hacé la primera consulta!
                </p>
            ) : (
                <ul className={`space-y-3 pb-10 ${pending ? 'opacity-60' : ''}`}>
                    {comments.map((c) => {
                        const mine = c.author_id === userId
                        return (
                            <li key={c.id} className="space-y-3 rounded-2xl border border-line bg-ivory p-3 shadow-sm">
                                <div className="flex gap-3">
                                    {c.author_avatar ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={c.author_avatar} alt="" referrerPolicy="no-referrer"
                                            className="h-10 w-10 shrink-0 rounded-full object-cover" />
                                    ) : (
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-straw-2 font-bold text-bark">
                                            {(c.author_name ?? '?').charAt(0).toUpperCase()}
                                        </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                                            <b className="truncate text-sm">{c.author_name ?? 'Visitante'}</b>
                                            <time dateTime={c.created_at} className="shrink-0 text-xs text-stone-500">{formatShortDate(c.created_at)}</time>
                                        </div>
                                        <p className="mt-0.5 whitespace-pre-wrap break-words text-stone-800">{c.body}</p>
                                        <div className="mt-1 flex flex-wrap gap-x-4">
                                            {canManage && !c.reply && replyingTo !== c.id && (
                                                <button onClick={() => setReplyingTo(c.id)} disabled={pending}
                                                    className="min-h-11 text-sm font-semibold text-forest disabled:opacity-40">
                                                    ↩ Responder
                                                </button>
                                            )}
                                            {(canManage || mine) && (
                                                <button onClick={() => removeComment(c.id)} disabled={pending}
                                                    className="min-h-11 text-sm font-semibold text-red-600 disabled:opacity-40">
                                                    🗑 Eliminar
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Respuesta institucional (un solo nivel) */}
                                {c.reply && (
                                    <div className="ml-6 space-y-1 rounded-xl border border-forest/30 bg-emerald-50 p-3">
                                        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                                            <b className="text-sm text-forest">🌳 {NEWS_AUTHOR}</b>
                                            <time dateTime={c.reply.created_at} className="text-xs text-stone-500">{formatShortDate(c.reply.created_at)}</time>
                                        </div>
                                        <p className="whitespace-pre-wrap break-words text-ink">{c.reply.body}</p>
                                        {canManage && (
                                            <button onClick={() => removeReply(c.reply!.id)} disabled={pending}
                                                className="min-h-11 text-sm font-semibold text-red-600 disabled:opacity-40">
                                                🗑 Eliminar respuesta
                                            </button>
                                        )}
                                    </div>
                                )}
                                {canManage && !c.reply && replyingTo === c.id && (
                                    <div className="ml-6">
                                        <ReplyBox newsId={newsId} commentId={c.id} onDone={() => setReplyingTo(null)} />
                                    </div>
                                )}
                            </li>
                        )
                    })}
                </ul>
            )}
        </section>
    )
}
