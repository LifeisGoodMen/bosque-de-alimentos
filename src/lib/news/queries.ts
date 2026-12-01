import { createClient } from '@/lib/supabase/server'
import { NEWS_PAGE_SIZE } from '@/lib/news/constants'
import type { NewsPost } from '@/types/news'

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
