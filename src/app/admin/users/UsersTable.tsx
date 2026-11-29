'use client'
import { useState, useTransition } from 'react'
import { revokeAccess, setPermission, setRole } from './actions'
import { PERMISSION_KEYS, PERMISSION_META, type AppRole, type Profile } from '@/types'

export function UsersTable({ profiles, currentUserId }: { profiles: Profile[]; currentUserId: string }) {
    const [pending, startTransition] = useTransition()
    const [error, setError] = useState<string | null>(null)

    const run = (fn: () => Promise<void>) =>
        startTransition(async () => {
            try { setError(null); await fn() } catch (e) { setError((e as Error).message) }
        })

    return (
        <div className="space-y-2">
            {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
            <div className="overflow-x-auto rounded-2xl border border-line bg-ivory">
                <table className={`w-full text-sm ${pending ? 'opacity-60' : ''}`}>
                    <thead className="bg-straw-2/40 text-left text-ink">
                        <tr>
                            <th className="p-3">Usuario</th>
                            <th className="p-3">Rol</th>
                            {PERMISSION_KEYS.map((k) => (
                                <th key={k} className="p-3 text-center" title={PERMISSION_META[k].description}>
                                    {PERMISSION_META[k].label}
                                </th>
                            ))}
                            <th className="p-3" />
                        </tr>
                    </thead>
                    <tbody>
                        {profiles.map((p) => {
                            const isSelf = p.id === currentUserId
                            const isAdmin = p.role === 'admin'
                            return (
                                <tr key={p.id} className="border-t">
                                    <td className="p-3">
                                        <div className="font-medium">{p.full_name ?? '—'} {isSelf && '(vos)'}</div>
                                        <div className="text-neutral-500">{p.email}</div>
                                    </td>
                                    <td className="p-3">
                                        <select value={p.role} disabled={isSelf || pending}
                                            onChange={(e) => run(() => setRole(p.id, e.target.value as AppRole))}
                                            className="field mt-0 w-auto">
                                            <option value="visitor">Visitante</option>
                                            <option value="user">Usuario</option>
                                            <option value="admin">Admin</option>
                                        </select>
                                    </td>
                                    {PERMISSION_KEYS.map((k) => (
                                        <td key={k} className="p-3 text-center">
                                            <input type="checkbox" checked={isAdmin || p[k]}
                                                disabled={isAdmin || p.role === 'visitor' || pending}
                                                onChange={(e) => run(() => setPermission(p.id, k, e.target.checked))} />
                                        </td>
                                    ))}
                                    <td className="p-3 text-right">
                                        {!isSelf && (
                                            <button disabled={pending} className="min-h-9 font-semibold text-red-600 hover:underline"
                                                onClick={() => confirm(`¿Revocar acceso a ${p.email}?`) && run(() => revokeAccess(p.id))}>
                                                Revocar
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
            <p className="text-xs text-neutral-500">Los admins tienen todos los permisos implícitos.</p>
        </div>
    )
}