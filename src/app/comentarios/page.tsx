import { PageHeader } from '@/components/PageHeader'
import { getCurrentProfile, taskAccess } from '@/lib/auth'
import { getCommentsPage } from '@/lib/comments/queries'
import { Pagination } from '@/components/news/Pagination'
import { CommentsView } from '@/components/comments/CommentsView'

export default async function CommentsPage({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
    const { pagina } = await searchParams
    const requested = Number.parseInt(pagina ?? '1', 10)
    const profile = await getCurrentProfile()
    const access = await taskAccess()

    let data
    try {
        data = await getCommentsPage(Number.isFinite(requested) ? requested : 1)
    } catch (e) {
        return (
            <main className="min-h-dvh bg-paper p-4 text-ink">
                <p className="rounded-lg bg-red-50 p-3 text-red-700">
                    No se pudieron cargar los comentarios: {(e as Error).message}
                </p>
            </main>
        )
    }

    const canModerate =
        !!profile && (profile.role === 'admin' || (profile.role === 'user' && profile.can_moderate_comments))

    return (
        <main className="min-h-dvh bg-paper px-3 pb-6 pt-3 text-ink">
            <PageHeader current="comentarios" showTasks={access.view} />
            <h1 className="mx-auto mb-4 mt-4 max-w-2xl text-3xl font-semibold">Nuestros visitantes dicen</h1>
            <CommentsView comments={data.comments} userId={profile?.id ?? null} canModerate={canModerate} />
            <div className="mx-auto max-w-2xl">
                <Pagination page={data.page} totalPages={data.totalPages} basePath="/comentarios"
                    prevLabel="‹ Más nuevos" nextLabel="Más antiguos ›" label="Páginas de comentarios" />
            </div>
        </main>
    )
}