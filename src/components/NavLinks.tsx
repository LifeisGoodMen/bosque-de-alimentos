import Link from 'next/link'

export function NavLinks({ showTasks, showAdmin }: { showTasks: boolean; showAdmin: boolean }) {
    const item = 'flex min-h-12 items-center justify-between rounded-xl border bg-black px-4 text-lg shadow-sm'
    return (
        <nav className="space-y-2">
            <Link href="/mapa" className={item}>🗺️ Mapa del bosque <span>›</span></Link>
            <Link href="/comentarios" className={item}>💬 Nuestros visitantes dicen <span>›</span></Link>
            {showTasks && <Link href="/tareas" className={item}>📋 Tareas <span>›</span></Link>}
            {showAdmin && <Link href="/admin/users" className={item}>⚙️ Administrar usuarios <span>›</span></Link>}
        </nav>
    )
}