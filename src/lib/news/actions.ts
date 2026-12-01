'use server'
import { revalidatePath } from 'next/cache'
import { canManageNews } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { NEWS_MAX_BODY, NEWS_MAX_TITLE } from '@/lib/news/constants'

export type NewsResult = { ok?: boolean; error?: string }

const NO_PERM = 'No tenés permiso para gestionar noticias'

export async function createNews(title: string, body: string): Promise<NewsResult> {
    if (!(await canManageNews())) return { error: NO_PERM }

    const t = title.trim()
    const b = body.trim()
    if (!b) return { error: 'Escribí el contenido de la noticia' }
    if (b.length > NEWS_MAX_BODY) return { error: `Máximo ${NEWS_MAX_BODY} caracteres` }
    if (t.length > NEWS_MAX_TITLE) return { error: `El título admite hasta ${NEWS_MAX_TITLE} caracteres` }

    const supabase = await createClient()
    const { error } = await supabase.from('news_posts').insert({ title: t || null, body: b })
    if (error) return { error: error.message }
    revalidatePath('/noticias')
    return { ok: true }
}

export async function deleteNews(id: string): Promise<NewsResult> {
    if (!(await canManageNews())) return { error: NO_PERM }
    const supabase = await createClient()
    const { data, error } = await supabase.from('news_posts').delete().eq('id', id).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    revalidatePath('/noticias')
    return { ok: true }
}
