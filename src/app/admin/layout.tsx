import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
    const me = await requireAdmin()
    return (
        <div className="mx-auto max-w-6xl p-6">
            <header className="mb-6 flex items-center justify-between border-b pb-4">
                <div>
                    <Link href="/" className="text-sm text-neutral-500 hover:underline">← Inicio</Link>
                    <h1 className="text-2xl font-semibold">Administración</h1>
                </div>
                <div className="text-right text-sm">
                    <div>{me.full_name ?? me.email}</div>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                        Tu rol: {me.role}
                    </span>
                </div>
            </header>
            {children}
        </div>
    )
}