import type { PlantCategory, Species } from '@/types/map'

/** Ficha de la especie (nombre, científico, categoría y etiquetas), igual en plantas y lotes. */
export function SpeciesInfo({ species, category }: { species: Species | undefined; category: PlantCategory | undefined }) {
    if (!species) return <p className="text-sm text-stone-600">Especie no encontrada.</p>
    return (
        <div className="space-y-2">
            <div className="flex items-start gap-2">
                <i className="mt-1.5 inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-line" style={{ background: species.color }} aria-hidden />
                <div>
                    <div className="font-display text-xl font-semibold leading-tight text-forest">{species.name}</div>
                    {species.scientific_name && <div className="italic text-stone-600">{species.scientific_name}</div>}
                </div>
            </div>
            {category && (
                <span className="inline-flex rounded-full border border-line bg-paper px-2.5 py-0.5 text-xs font-semibold">{category.name}</span>
            )}
            {species.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                    {species.tags.map((t) => (
                        <span key={t} className="rounded-md bg-straw-2/60 px-2 py-0.5 text-xs font-medium text-bark">#{t}</span>
                    ))}
                </div>
            )}
            {species.notes && <p className="whitespace-pre-wrap text-sm text-stone-700">{species.notes}</p>}
        </div>
    )
}
