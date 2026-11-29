import { LoginButton } from './LoginButton'

export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{ next?: string }>
}) {
    const { next } = await searchParams
    return (
        <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
            <h1 className="text-2xl font-semibold">Ingresar</h1>
            <p className="text-sm text-neutral-600">
                Necesitás cuenta de Google para comentar o administrar.
            </p>
            <LoginButton next={next?.startsWith('/') ? next : '/'} />
        </main>
    )
}