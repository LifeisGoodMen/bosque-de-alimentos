'use client'
import { useState, useTransition } from 'react'
import { createNews } from '@/lib/news/actions'
import { NEWS_AUTHOR, NEWS_MAX_BODY, NEWS_MAX_TITLE } from '@/lib/news/constants'

/** Formulario para publicar una noticia (solo lo ve quien tiene permiso). */
export function NewsComposer() {
    const [open, setOpen] = useState(false)
    const [title, setTitle] = useState('')
    const [body, setBody] = useState('')
    const [err, setErr] = useState<string | null>(null)
    const [pending, start] = useTransition()

    const publish = () =>
        start(async () => {
            const res = await createNews(title, body)
            if (res.ok) { setTitle(''); setBody(''); setErr(null); setOpen(false) }
            else setErr(res.error ?? 'Error')
        })

    if (!open) {
        return (
            <button onClick={() => setOpen(true)} className="btn btn-primary w-full">＋ Nueva noticia</button>
        )
    }

    return (
        <section className="space-y-3 rounded-2xl border border-forest bg-ivory p-4 shadow-sm">
            <h2 className="font-display text-lg font-semibold">Nueva noticia</h2>
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-800">
                Se publicará como <b>“{NEWS_AUTHOR}”</b>, sin tu nombre.
            </p>
            <label className="block text-sm font-semibold">Título (opcional)
                <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={NEWS_MAX_TITLE}
                    placeholder="Ej.: Llegó la cosecha de tomates" className="field" />
            </label>
            <label className="block text-sm font-semibold">Mensaje *
                <textarea rows={6} value={body} onChange={(e) => setBody(e.target.value)} maxLength={NEWS_MAX_BODY}
                    className="field" />
            </label>
            <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-stone-500">{body.length}/{NEWS_MAX_BODY}</span>
                <div className="flex gap-2">
                    <button onClick={() => { setOpen(false); setErr(null) }} disabled={pending} className="btn">Cancelar</button>
                    <button onClick={publish} disabled={pending || !body.trim()} className="btn btn-primary">
                        {pending ? 'Publicando…' : 'Publicar'}
                    </button>
                </div>
            </div>
            {err && <p className="text-sm text-red-600">{err}</p>}
        </section>
    )
}
