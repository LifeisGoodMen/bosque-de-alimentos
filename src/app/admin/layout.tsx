import Link from 'next/link'
import { requireUserManager } from '@/lib/auth'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
    const me = await requireUserManager()
    return (
        <div className="mx-auto max-w-6xl px-4 py-6">
            <header className="mb-6 flex items-center justify-between border-b border-line pb-4">
                <div>
                    <Link href="/" className="inline-flex min-h-11 items-center text-sm font-semibold text-bark hover:underline">← Inicio</Link>
                    <h1 className="text-2xl font-semibold">Administración</h1>
                </div>
                <div className="text-right text-sm">
                    <div>{me.full_name ?? me.email}</div>
                    <span className="rounded-full bg-straw-2 px-2.5 py-0.5 text-xs font-semibold text-bark">
                        {me.role === 'admin' ? 'Administrador' : 'Gerente de usuarios'}
                    </span>
                </div>
            </header>
            {children}
        </div>
    )
}