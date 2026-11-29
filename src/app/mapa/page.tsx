import Link from 'next/link'
import { getBatches, getCategories, getPlants, getTerrainConfig } from '@/lib/map/queries'
import { getTasks } from '@/lib/tasks/queries'
import { canEditTerrain, canManageMap, getCurrentProfile, taskAccess } from '@/lib/auth'
import { MapView } from '@/components/map/MapView'
import type { Task } from '@/types/tasks'

export default async function MapPage({
    searchParams,
}: {
    searchParams: Promise<{ tarea?: string; ubicar?: string }>
}) {
    const sp = await searchParams
    const access = await taskAccess()

    let data
    try {
        const [config, plants, batches, categories, tasks] = await Promise.all([
            getTerrainConfig(), getPlants(), getBatches(), getCategories(),
            // Sin permiso, ni siquiera se consultan las tareas
            access.view ? getTasks() : Promise.resolve([] as Task[]),
        ])
        data = { config, plants, batches, categories, tasks: tasks.filter((t) => t.status !== 'completed') }
    } catch (e) {
        return (
            <main className="mx-auto max-w-3xl p-6">
                <p className="rounded bg-red-50 p-3 text-red-700">
                    No se pudo cargar el mapa: {(e as Error).message}
                </p>
            </main>
        )
    }
    const [canEdit, canManage, profile] = await Promise.all([
        canEditTerrain(), canManageMap(), getCurrentProfile(),
    ])

    return (
        <main className="fixed inset-0 flex flex-col gap-2 p-3">
            <header className="flex items-center gap-4">
                <Link href="/" className="text-sm text-neutral-500 hover:underline">← Inicio</Link>
                <Link href="/comentarios" className="ml-auto text-sm text-emerald-400 underline">Comentarios</Link>
                {access.view && <Link href="/tareas" className="text-sm text-emerald-400 underline">Tareas</Link>}
            </header>
            <MapView
                config={data.config}
                plants={data.plants}
                batches={data.batches}
                categories={data.categories}
                tasks={data.tasks}
                access={access}
                userId={profile?.id ?? ''}
                focusId={sp.tarea ?? null}
                placeId={sp.ubicar ?? null}
                canEdit={canEdit}
                canManageMap={canManage}
            />
        </main>
    )
}