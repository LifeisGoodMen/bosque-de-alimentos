import { PageHeader } from '@/components/PageHeader'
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
            <main className="min-h-dvh bg-paper p-4 text-ink">
                <p className="rounded-lg bg-red-50 p-3 text-red-700">No se pudieron cargar las tareas: {(e as Error).message}</p>
            </main>
        )
    }

    return (
        <main className="min-h-dvh bg-paper px-3 pb-6 pt-3 text-ink">
            <PageHeader current="tareas" showTasks />
            <h1 className="mx-auto mb-1 mt-4 max-w-2xl text-3xl font-semibold">Tareas</h1>
            <TasksView tasks={tasks} access={access} userId={profile.id} focusId={tarea ?? null} />
        </main>
    )
}