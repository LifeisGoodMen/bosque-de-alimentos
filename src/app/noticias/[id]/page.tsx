import Link from 'next/link'
import { notFound } from 'next/navigation'
import { canManageNews, getCurrentProfile, taskAccess } from '@/lib/auth'
import { getNewsById, getNewsComments } from '@/lib/news/queries'
import { PageHeader } from '@/components/PageHeader'
import { NewsCard } from '@/components/news/NewsCard'
import { NewsComments } from '@/components/news/NewsComments'

export const metadata = { title: 'Noticia' }

export default async function NewsDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params

    let post, comments
    try {
        post = await getNewsById(id)
        if (post) comments = await getNewsComments(post.id)
    } catch (e) {
        return (
            <main className="min-h-dvh bg-paper p-4 text-ink">
                <p className="rounded-lg bg-red-50 p-3 text-red-700">
                    No se pudo cargar la noticia: {(e as Error).message}
                </p>
            </main>
        )
    }
    if (!post || !comments) notFound()

    const [profile, access, canManage] = await Promise.all([getCurrentProfile(), taskAccess(), canManageNews()])

    return (
        <main className="min-h-dvh bg-paper px-3 pb-6 pt-3 text-ink">
            <PageHeader current="noticias" showTasks={access.view} />
            <div className="mx-auto mt-3 max-w-2xl space-y-3">
                <Link href="/noticias" className="btn min-h-10 w-fit px-3 text-sm text-forest">
                    ‹ Todas las noticias
                </Link>
                <NewsCard post={{ ...post, comment_count: comments.length }} canDelete={canManage} detail />
                <div className="pt-3" />
                <NewsComments newsId={post.id} comments={comments} userId={profile?.id ?? null} canManage={canManage} />
            </div>
        </main>
    )
}
