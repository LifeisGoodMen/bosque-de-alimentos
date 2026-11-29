import { LoginButton } from './LoginButton'

export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{ next?: string }>
}) {
    const { next } = await searchParams
    return (
        <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 p-6">
            <section className="space-y-4 rounded-2xl border border-line bg-ivory p-6 shadow-sm">
                <h1 className="text-3xl font-semibold">Ingresar</h1>
                <p className="text-base text-stone-600">
                    Necesitás cuenta de Google para comentar o administrar.
                </p>
                <LoginButton next={next?.startsWith('/') ? next : '/'} />
            </section>
        </main>
    )
}
