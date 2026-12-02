'use server'
import { revalidatePath } from 'next/cache'
import { canManageNews, getCurrentProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export type CommentResult = { ok?: boolean; error?: string }

const MAX_COMMENT = 300
const MAX_REPLY = 500
const NO_PERM = 'No tenés permiso para esta acción'

const refresh = (newsId: string) => {
    revalidatePath(`/noticias/${newsId}`)
    revalidatePath('/noticias')   // el contador de las tarjetas
}

/** Comenta una noticia. Requiere sesión; nombre y foto los completa la base desde el perfil. */
export async function postNewsComment(newsId: string, body: string): Promise<CommentResult> {
    if (!(await getCurrentProfile())) return { error: 'Tenés que iniciar sesión para comentar' }
    const text = body.trim()
    if (!text) return { error: 'Escribí algo antes de publicar' }
    if (text.length > MAX_COMMENT) return { error: `Máximo ${MAX_COMMENT} caracteres` }

    const supabase = await createClient()
    const { error } = await supabase.from('news_comments').insert({ news_id: newsId, body: text })
    if (error) return { error: error.message }   // incluye el aviso del antispam
    refresh(newsId)
    return { ok: true }
}

/** Borra un comentario: su autor, o quien gestiona noticias (la base lo exige). */
export async function deleteNewsComment(newsId: string, commentId: string): Promise<CommentResult> {
    if (!(await getCurrentProfile())) return { error: 'Tenés que iniciar sesión' }
    const supabase = await createClient()
    const { data, error } = await supabase.from('news_comments').delete().eq('id', commentId).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'No tenés permiso para borrar este comentario' }
    refresh(newsId)
    return { ok: true }
}

/** Respuesta institucional ("Bosque de Alimentos"). Una por comentario, sin hilos. */
export async function postNewsReply(newsId: string, commentId: string, body: string): Promise<CommentResult> {
    if (!(await canManageNews())) return { error: NO_PERM }
    const text = body.trim()
    if (!text) return { error: 'Escribí la respuesta' }
    if (text.length > MAX_REPLY) return { error: `Máximo ${MAX_REPLY} caracteres` }

    const supabase = await createClient()
    const { error } = await supabase.from('news_replies').insert({ comment_id: commentId, body: text })
    if (error) {
        return { error: error.code === '23505' ? 'Este comentario ya tiene una respuesta' : error.message }
    }
    refresh(newsId)
    return { ok: true }
}

export async function deleteNewsReply(newsId: string, replyId: string): Promise<CommentResult> {
    if (!(await canManageNews())) return { error: NO_PERM }
    const supabase = await createClient()
    const { data, error } = await supabase.from('news_replies').delete().eq('id', replyId).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    refresh(newsId)
    return { ok: true }
}
