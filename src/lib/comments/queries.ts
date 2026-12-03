import { createClient } from '@/lib/supabase/server'
import { COMMENTS_PAGE_SIZE } from '@/lib/comments/constants'
import type { VisitorComment } from '@/types/comments'

export interface CommentsPage {
    comments: VisitorComment[]
    page: number         // página real (ya ajustada si pidieron una que no existe)
    totalPages: number
    total: number
}

/** Comentarios de una página, los más nuevos primero. Funciona sin sesión. */
export async function getCommentsPage(requestedPage: number): Promise<CommentsPage> {
    const supabase = await createClient()

    const { count, error: e1 } = await supabase
        .from('visitor_comments').select('id', { count: 'exact', head: true })
    if (e1) throw new Error(e1.message)

    const total = count ?? 0
    const totalPages = Math.max(1, Math.ceil(total / COMMENTS_PAGE_SIZE))
    const page = Math.min(Math.max(1, requestedPage), totalPages)
    const from = (page - 1) * COMMENTS_PAGE_SIZE

    const { data, error } = await supabase
        .from('visitor_comments')
        .select('id, author_id, author_name, author_avatar, body, created_at')
        .order('created_at', { ascending: false })
        .range(from, from + COMMENTS_PAGE_SIZE - 1)
    if (error) throw new Error(error.message)

    return { comments: (data ?? []) as VisitorComment[], page, totalPages, total }
}
