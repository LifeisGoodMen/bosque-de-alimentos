import { canManageNews, taskAccess } from '@/lib/auth'
import { getNewsPage } from '@/lib/news/queries'
import { PageHeader } from '@/components/PageHeader'
import { NewsCard } from '@/components/news/NewsCard'
import { NewsComposer } from '@/components/news/NewsComposer'
import { Pagination } from '@/components/news/Pagination'

export const metadata = { title: 'Noticias' }

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
    const { pagina } = await searchParams
    const requested = Number.parseInt(pagina ?? '1', 10)
    const access = await taskAccess()
    const canManage = await canManageNews()

    let data
    try {
        data = await getNewsPage(Number.isFinite(requested) ? requested : 1)
    } catch (e) {
        return (
            <main className="min-h-dvh bg-paper p-4 text-ink">
                <p className="rounded-lg bg-red-50 p-3 text-red-700">
                    No se pudieron cargar las noticias: {(e as Error).message}
                </p>
            </main>
        )
    }

    return (
        <main className="min-h-dvh bg-paper px-3 pb-6 pt-3 text-ink">
            <PageHeader current="noticias" showTasks={access.view} />
            <h1 className="mx-auto mb-4 mt-4 max-w-2xl text-3xl font-semibold">Novedades del bosque</h1>

            <div className="mx-auto max-w-2xl space-y-4">
                {canManage && <NewsComposer />}

                {data.posts.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-stone-400 bg-ivory/60 p-8 text-center text-stone-600">
                        Todavía no hay noticias.
                    </p>
                ) : (
                    data.posts.map((post) => <NewsCard key={post.id} post={post} canDelete={canManage} />)
                )}

                <Pagination page={data.page} totalPages={data.totalPages} />
            </div>
        </main>
    )
}
