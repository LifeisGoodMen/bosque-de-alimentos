import Link from 'next/link'
import { getBatches, getCategories, getPlants, getTerrainConfig } from '@/lib/map/queries'
import { MapView } from '@/components/map/MapView'
import { canEditTerrain, canManageMap, taskAccess } from '@/lib/auth'

export default async function MapPage() {
    let data
    try {
        const [config, plants, batches, categories] = await Promise.all([
            getTerrainConfig(), getPlants(), getBatches(), getCategories(),
        ])
        data = { config, plants, batches, categories }
    } catch (e) {
        return (
            <main className="mx-auto max-w-3xl p-6">
                <p className="rounded bg-red-50 p-3 text-red-700">
                    No se pudo cargar el mapa: {(e as Error).message}
                </p>
            </main>
        )
    }
    const [canEdit, canManage, access] = await Promise.all([canEditTerrain(), canManageMap(), taskAccess()])

    return (
        <main className="fixed inset-0 flex flex-col gap-2 p-3">
            <header className="flex items-center gap-4">
                <Link href="/" className="text-sm text-neutral-500 hover:underline">← Inicio</Link>
                <h1 className="text-xl font-semibold">Mapa del bosque</h1>
                {access.view && <Link href="/tareas" className="ml-auto text-sm text-emerald-400 underline">Tareas</Link>}
            </header>
            <MapView
                config={data.config}
                plants={data.plants}
                batches={data.batches}
                categories={data.categories}
                canEdit={canEdit}
                canManageMap={canManage}
            />
        </main>
    )
}