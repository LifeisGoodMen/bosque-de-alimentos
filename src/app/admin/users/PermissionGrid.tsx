'use client'
import { PERMISSION_GROUPS, PERMISSION_META, type PermissionKey } from '@/types'

interface Props {
    /** Modo formulario: casillas sin estado propio, con name (para InviteForm). */
    formMode?: boolean
    /** Modo controlado: valores actuales y qué hacer al tocar. */
    values?: Partial<Record<PermissionKey, boolean>>
    onToggle?: (key: PermissionKey, checked: boolean) => void
    disabled?: boolean
    /** Permisos que no se pueden tocar (ej. "Gestionar usuarios" para un gerente). */
    lockedKeys?: PermissionKey[]
    /** Muestra la descripción debajo de cada permiso (por defecto solo el nombre). */
    showDescriptions?: boolean
}

/** Permisos agrupados por sección, con casillas grandes y táctiles. */
export function PermissionGrid({ formMode, values, onToggle, disabled, lockedKeys = [], showDescriptions = false }: Props) {
    return (
        <div className="space-y-3">
            {PERMISSION_GROUPS.map((g) => (
                <section key={g.title} className="space-y-1.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-bark">
                        <span aria-hidden>{g.icon}</span> {g.title}
                    </h3>
                    <div className="grid gap-2 sm:grid-cols-2">
                        {g.keys.map((k) => {
                            const locked = disabled || lockedKeys.includes(k)
                            return (
                                <label key={k}
                                    title={PERMISSION_META[k].description}
                                    className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-line bg-ivory px-3 py-2 has-[:checked]:border-forest has-[:checked]:bg-emerald-50 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
                                    <input type="checkbox" className="h-6 w-6 shrink-0 accent-forest"
                                        {...(formMode
                                            ? { name: k }
                                            : { checked: !!values?.[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => onToggle?.(k, e.target.checked) })}
                                        disabled={locked} />
                                    <span className="min-w-0">
                                        <span className="block text-base font-semibold leading-snug text-ink">{PERMISSION_META[k].label}</span>
                                        {showDescriptions && <span className="block text-sm text-stone-600">{PERMISSION_META[k].description}</span>}
                                    </span>
                                </label>
                            )
                        })}
                    </div>
                </section>
            ))}
        </div>
    )
}
