import { createClient } from '@/lib/supabase/server'
import { NEWS_PAGE_SIZE } from '@/lib/news/constants'
import type { NewsComment, NewsPost, NewsReply } from '@/types/news'

interface Row {
    id: string
    title: string | null
    body: string
    created_at: string
    news_comments: { count: number }[] | null
}

export interface NewsPage {
    posts: NewsPost[]
    page: number         // página real (ya ajustada si pidieron una que no existe)
    totalPages: number
    total: number
}

/** Noticias de una página, las más nuevas primero. Funciona sin sesión. */
export async function getNewsPage(requestedPage: number): Promise<NewsPage> {
    const supabase = await createClient()

    const { count, error: e1 } = await supabase
        .from('news_posts').select('id', { count: 'exact', head: true })
    if (e1) throw new Error(e1.message)

    const total = count ?? 0
    const totalPages = Math.max(1, Math.ceil(total / NEWS_PAGE_SIZE))
    const page = Math.min(Math.max(1, requestedPage), totalPages)
    const from = (page - 1) * NEWS_PAGE_SIZE

    // Columnas explícitas: nunca se pide created_by (el autor real no se expone)
    const { data, error } = await supabase
        .from('news_posts')
        .select('id, title, body, created_at, news_comments(count)')
        .order('created_at', { ascending: false })
        .range(from, from + NEWS_PAGE_SIZE - 1)
    if (error) throw new Error(error.message)

    const posts = ((data ?? []) as unknown as Row[]).map((r) => ({
        id: r.id,
        title: r.title,
        body: r.body,
        created_at: r.created_at,
        comment_count: r.news_comments?.[0]?.count ?? 0,
    }))
    return { posts, page, totalPages, total }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Una noticia por id, o null si no existe (o el id no es válido). */
export async function getNewsById(id: string): Promise<Omit<NewsPost, 'comment_count'> | null> {
    if (!UUID_RE.test(id)) return null
    const supabase = await createClient()
    const { data, error } = await supabase
        .from('news_posts').select('id, title, body, created_at').eq('id', id).maybeSingle()
    if (error) throw new Error(error.message)
    return data
}

interface CommentRow {
    id: string
    author_id: string
    author_name: string | null
    author_avatar: string | null
    body: string
    created_at: string
    news_replies: NewsReply | NewsReply[] | null
}

/** Comentarios de una noticia (más viejos primero), cada uno con su respuesta si la tiene. */
export async function getNewsComments(newsId: string): Promise<NewsComment[]> {
    const supabase = await createClient()
    const { data, error } = await supabase
        .from('news_comments')
        .select('id, author_id, author_name, author_avatar, body, created_at, news_replies(id, body, created_at)')
        .eq('news_id', newsId)
        .order('created_at', { ascending: true })
    if (error) throw new Error(error.message)

    return ((data ?? []) as unknown as CommentRow[]).map((r) => ({
        id: r.id,
        author_id: r.author_id,
        author_name: r.author_name,
        author_avatar: r.author_avatar,
        body: r.body,
        created_at: r.created_at,
        reply: (Array.isArray(r.news_replies) ? r.news_replies[0] : r.news_replies) ?? null,
    }))
}
