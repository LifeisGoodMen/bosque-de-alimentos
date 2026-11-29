'use server'
import { revalidatePath } from 'next/cache'
import { getCurrentProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export type CommentResult = { ok?: boolean; error?: string }

export async function postComment(body: string): Promise<CommentResult> {
    const me = await getCurrentProfile()
    if (!me) return { error: 'Tenés que iniciar sesión para comentar' }

    const text = body.trim()
    if (!text) return { error: 'Escribí algo antes de publicar' }
    if (text.length > 1000) return { error: 'Máximo 1000 caracteres' }

    const supabase = await createClient()
    const { error } = await supabase.from('visitor_comments').insert({ body: text })
    if (error) return { error: error.message }
    revalidatePath('/comentarios')
    return { ok: true }
}

export async function deleteComment(id: string): Promise<CommentResult> {
    const me = await getCurrentProfile()
    if (!me) return { error: 'Tenés que iniciar sesión' }

    const supabase = await createClient()
    const { data, error } = await supabase.from('visitor_comments').delete().eq('id', id).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'No tenés permiso para borrar este comentario' }
    revalidatePath('/comentarios')
    return { ok: true }
}