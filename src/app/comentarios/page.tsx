import Link from 'next/link'
import { getCurrentProfile } from '@/lib/auth'
import { getComments } from '@/lib/comments/queries'
import { CommentsView } from '@/components/comments/CommentsView'

export default async function CommentsPage() {
    const profile = await getCurrentProfile()

    let comments
    try {
        comments = await getComments()
    } catch (e) {
        return (
            <main className="min-h-dvh bg-stone-50 p-4 text-stone-900">
                <p className="rounded-lg bg-red-50 p-3 text-red-700">
                    No se pudieron cargar los comentarios: {(e as Error).message}
                </p>
            </main>
        )
    }

    const canModerate =
        !!profile && (profile.role === 'admin' || (profile.role === 'user' && profile.can_delete_comments))

    return (
        <main className="min-h-dvh bg-stone-50 px-3 pb-6 pt-3 text-stone-900">
            <header className="mx-auto mb-3 flex max-w-2xl items-center gap-3">
                <Link href="/" className="flex min-h-11 items-center text-sm text-stone-500">← Inicio</Link>
                <h1 className="text-xl font-semibold">Nuestros visitantes dicen</h1>
            </header>
            <CommentsView comments={comments} userId={profile?.id ?? null} canModerate={canModerate} />
        </main>
    )
}