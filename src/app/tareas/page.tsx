import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentProfile, taskAccess } from '@/lib/auth'
import { getTasks } from '@/lib/tasks/queries'
import { TasksView } from '@/components/tasks/TasksView'

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ tarea?: string }> }) {
    const { tarea } = await searchParams
    const profile = await getCurrentProfile()
    if (!profile) redirect('/login?next=/tareas')

    const access = await taskAccess()
    if (!access.view) redirect('/')   // visitantes y usuarios sin permiso de tareas

    let tasks
    try {
        tasks = await getTasks()
    } catch (e) {
        return (
            <main className="min-h-dvh bg-stone-50 p-4 text-stone-900">
                <p className="rounded-lg bg-red-50 p-3 text-red-700">No se pudieron cargar las tareas: {(e as Error).message}</p>
            </main>
        )
    }

    return (
        <main className="min-h-dvh bg-stone-50 px-3 pb-6 pt-3 text-stone-900">
            <header className="mx-auto mb-1 flex max-w-2xl items-center gap-3">
                <Link href="/" className="flex min-h-11 items-center text-sm text-stone-500">← Inicio</Link>
                <h1 className="text-xl font-semibold">Tareas</h1>
                <Link href="/comentarios" className="ml-auto text-sm text-emerald-400 underline">Comentarios</Link>
                <Link href="/mapa" className="flex min-h-11 items-center text-sm text-emerald-700 underline">Ver mapa</Link>
            </header>
            <TasksView tasks={tasks} access={access} userId={profile.id} focusId={tarea ?? null} />
        </main>
    )
}