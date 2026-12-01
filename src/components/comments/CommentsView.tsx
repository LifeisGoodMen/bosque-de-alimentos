'use client'
import { useState, useTransition } from 'react'
import { createClient } from '@/lib/supabase/client'
import { deleteComment, postComment } from '@/lib/comments/actions'
import type { VisitorComment } from '@/types/comments'
import { ProfileNotice } from './ProfileNotice'

interface Props {
    comments: VisitorComment[]
    userId: string | null      // null = visitante sin sesión
    canModerate: boolean       // admin o can_moderate_comments (rol user)
}

const MAX = 300

function ago(iso: string) {
    const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
    if (m < 1) return 'recién'
    if (m < 60) return `hace ${m} min`
    const h = Math.floor(m / 60)
    if (h < 24) return `hace ${h} h`
    const d = Math.floor(h / 24)
    if (d < 30) return `hace ${d} d`
    return new Date(iso).toLocaleDateString('es-UY')
}

export function CommentsView({ comments, userId, canModerate }: Props) {
    const [text, setText] = useState('')
    const [err, setErr] = useState<string | null>(null)
    const [pending, start] = useTransition()
    const [signing, setSigning] = useState(false)

    const signIn = async () => {
        setSigning(true)
        const supabase = createClient()
        await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent('/comentarios')}` },
        })
    }

    const publish = () =>
        start(async () => {
            const res = await postComment(text)
            if (res.ok) { setText(''); setErr(null) }
            else setErr(res.error ?? 'Error')
        })

    const remove = (c: VisitorComment) => {
        if (!confirm('¿Eliminar este comentario?')) return
        start(async () => {
            const res = await deleteComment(c.id)
            setErr(res.error ?? null)
        })
    }

    return (
        <div className="mx-auto max-w-2xl space-y-4">
            {/* Formulario / invitación a iniciar sesión */}
            <section className="rounded-2xl border border-line bg-ivory p-4 shadow-sm">
                {userId ? (
                    <div className="space-y-2">
                        <ProfileNotice />
                        <label className="block text-sm font-semibold">Dejá tu comentario
                            <textarea rows={3} maxLength={MAX} value={text} onChange={(e) => setText(e.target.value)}
                                placeholder="Contanos qué te pareció el bosque…"
                                className="field" />
                        </label>
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-xs text-stone-500">{text.length}/{MAX}</span>
                            <button onClick={publish} disabled={pending || !text.trim()}
                                className="btn btn-primary px-5">
                                {pending ? 'Publicando…' : 'Publicar'}
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3 text-center">
                        <p className="text-stone-700">Para comentar, ingresá con tu cuenta de Google. Leer es libre.</p>
                        <ProfileNotice className="text-left" />
                        <button onClick={signIn} disabled={signing}
                            className="btn btn-primary px-5">
                            {signing ? 'Redirigiendo…' : 'Ingresar con Google para comentar'}
                        </button>
                    </div>
                )}
                {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
            </section>

            {/* Lista */}
            {comments.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-stone-400 bg-ivory/60 p-8 text-center text-stone-600">
                    Todavía no hay comentarios. ¡Sé el primero!
                </p>
            ) : (
                <ul className="space-y-3 pb-10">
                    {comments.map((c) => {
                        const mine = c.author_id === userId
                        return (
                            <li key={c.id} className="flex gap-3 rounded-2xl border border-line bg-ivory p-3 shadow-sm">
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
                                    <div className="flex items-baseline justify-between gap-2">
                                        <b className="truncate text-sm">{c.author_name ?? 'Visitante'}</b>
                                        <span className="shrink-0 text-xs text-stone-500">{ago(c.created_at)}</span>
                                    </div>
                                    <p className="mt-0.5 whitespace-pre-wrap break-words text-stone-800">{c.body}</p>
                                    {(canModerate || mine) && (
                                        <button onClick={() => remove(c)} disabled={pending}
                                            className="mt-1 min-h-10 text-sm font-semibold text-red-600 disabled:opacity-40">
                                            🗑 Eliminar
                                        </button>
                                    )}
                                </div>
                            </li>
                        )
                    })}
                </ul>
            )}
        </div>
    )
}