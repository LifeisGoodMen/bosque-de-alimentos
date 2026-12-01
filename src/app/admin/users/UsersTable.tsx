'use client'
import { useState, useTransition } from 'react'
import { revokeAccess, setPermission, setRole } from './actions'
import { PermissionGrid } from './PermissionGrid'
import { PERMISSION_KEYS, type AppRole, type PermissionKey, type Profile } from '@/types'

const ROLE_LABEL: Record<AppRole, string> = { visitor: 'Visitante', user: 'Usuario', admin: 'Administrador' }

interface Props {
    profiles: Profile[]
    currentUserId: string
    viewerIsAdmin: boolean   // un gerente (sin ser admin) tiene límites; la base los exige también
}

export function UsersTable({ profiles, currentUserId, viewerIsAdmin }: Props) {
    const [pending, startTransition] = useTransition()
    const [error, setError] = useState<string | null>(null)

    const run = (fn: () => Promise<void>) =>
        startTransition(async () => {
            try { setError(null); await fn() } catch (e) { setError((e as Error).message) }
        })

    return (
        <div className="space-y-3">
            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

            <ul className={`space-y-4 ${pending ? 'opacity-60' : ''}`}>
                {profiles.map((p) => {
                    const isSelf = p.id === currentUserId
                    const isAdmin = p.role === 'admin'
                    const isManager = !isAdmin && p.can_manage_users
                    // Un gerente no puede tocarse a sí mismo, ni a un admin, ni a otro gerente
                    const locked = isSelf || (!viewerIsAdmin && (isAdmin || isManager))
                    const note = isSelf
                        ? 'No podés modificar tus propios permisos.'
                        : locked
                            ? (isAdmin ? 'Solo un administrador puede modificar a otro administrador.' : 'Solo un administrador puede modificar a un gerente.')
                            : isAdmin
                                ? 'Los administradores tienen todos los permisos.'
                                : p.role === 'visitor'
                                    ? 'Pasalo a Usuario para poder darle permisos.'
                                    : null
                    const values = Object.fromEntries(PERMISSION_KEYS.map((k) => [k, isAdmin || p[k]])) as Record<PermissionKey, boolean>

                    return (
                        <li key={p.id} className="space-y-4 rounded-2xl border border-line bg-ivory p-4 shadow-sm">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-base font-semibold">{p.full_name ?? '—'}</span>
                                        {isSelf && <span className="rounded-full bg-straw-2 px-2 py-0.5 text-xs font-semibold text-bark">vos</span>}
                                        {isManager && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-800">Gerente</span>}
                                    </div>
                                    <div className="break-all text-sm text-stone-500">{p.email}</div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <select value={p.role} disabled={locked || pending} aria-label={`Rol de ${p.email}`}
                                        onChange={(e) => run(() => setRole(p.id, e.target.value as AppRole))}
                                        className="field mt-0 w-auto">
                                        <option value="visitor">{ROLE_LABEL.visitor}</option>
                                        <option value="user">{ROLE_LABEL.user}</option>
                                        {(viewerIsAdmin || isAdmin) && <option value="admin">{ROLE_LABEL.admin}</option>}
                                    </select>
                                    {!locked && (
                                        <button disabled={pending} className="btn btn-danger text-sm"
                                            onClick={() => confirm(`¿Revocar acceso a ${p.email}?`) && run(() => revokeAccess(p.id))}>
                                            Revocar
                                        </button>
                                    )}
                                </div>
                            </div>

                            {note && <p className="text-sm text-stone-600">{note}</p>}

                            <PermissionGrid
                                values={values}
                                disabled={locked || isAdmin || p.role === 'visitor' || pending}
                                lockedKeys={viewerIsAdmin ? [] : ['can_manage_users']}
                                onToggle={(k, checked) => run(() => setPermission(p.id, k, checked))}
                            />
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}
