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

interface CardProps {
    p: Profile
    isSelf: boolean
    viewerIsAdmin: boolean
    pending: boolean
    run: (fn: () => Promise<void>) => void
}

function UserCard({ p, isSelf, viewerIsAdmin, pending, run }: CardProps) {
    const [open, setOpen] = useState(false)

    const isAdmin = p.role === 'admin'
    const isManager = !isAdmin && p.can_manage_users
    // Un gerente no puede tocarse a sí mismo, ni a un admin, ni a otro gerente
    const locked = isSelf || (!viewerIsAdmin && (isAdmin || isManager))
    const values = Object.fromEntries(PERMISSION_KEYS.map((k) => [k, isAdmin || p[k]])) as Record<PermissionKey, boolean>
    const active = PERMISSION_KEYS.filter((k) => values[k]).length
    const summary = isAdmin ? 'todos' : active === 0 ? 'ninguno' : String(active)

    const note = isSelf
        ? 'No podés modificar tus propios permisos.'
        : locked
            ? (isAdmin ? 'Solo un administrador puede modificar a otro administrador.' : 'Solo un administrador puede modificar a un gerente.')
            : isAdmin
                ? 'Los administradores tienen todos los permisos.'
                : p.role === 'visitor'
                    ? 'Pasalo a Usuario para poder darle permisos.'
                    : null

    return (
        <li className="rounded-2xl border border-line bg-ivory shadow-sm">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3">
                <div className="min-w-0 flex-1 basis-48">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-base font-semibold">{p.full_name ?? '—'}</span>
                        {isSelf && <span className="rounded-full bg-straw-2 px-2 py-0.5 text-xs font-semibold text-bark">vos</span>}
                        {isManager && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-800">Gerente</span>}
                    </div>
                    <div className="truncate text-sm text-stone-500">{p.email}</div>
                </div>
                <select value={p.role} disabled={locked || pending} aria-label={`Rol de ${p.email}`}
                    onChange={(e) => run(() => setRole(p.id, e.target.value as AppRole))}
                    className="field mt-0 w-auto">
                    <option value="visitor">{ROLE_LABEL.visitor}</option>
                    <option value="user">{ROLE_LABEL.user}</option>
                    {(viewerIsAdmin || isAdmin) && <option value="admin">{ROLE_LABEL.admin}</option>}
                </select>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-line px-3">
                <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
                    className="flex min-h-11 items-center gap-2 text-sm font-semibold text-forest">
                    🔑 Permisos: {summary} <span aria-hidden>{open ? '▲' : '▼'}</span>
                </button>
                {!locked && (
                    <button disabled={pending} className="min-h-11 px-2 text-sm font-semibold text-red-600 hover:underline disabled:opacity-40"
                        onClick={() => confirm(`¿Revocar acceso a ${p.email}?`) && run(() => revokeAccess(p.id))}>
                        Revocar
                    </button>
                )}
            </div>

            {open && (
                <div className="space-y-3 border-t border-line p-3">
                    {note && <p className="text-sm text-stone-600">{note}</p>}
                    <PermissionGrid
                        values={values}
                        disabled={locked || isAdmin || p.role === 'visitor' || pending}
                        lockedKeys={viewerIsAdmin ? [] : ['can_manage_users']}
                        onToggle={(k, checked) => run(() => setPermission(p.id, k, checked))}
                    />
                </div>
            )}
        </li>
    )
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
            <ul className={`space-y-2 ${pending ? 'opacity-60' : ''}`}>
                {profiles.map((p) => (
                    <UserCard key={p.id} p={p} isSelf={p.id === currentUserId}
                        viewerIsAdmin={viewerIsAdmin} pending={pending} run={run} />
                ))}
            </ul>
        </div>
    )
}
