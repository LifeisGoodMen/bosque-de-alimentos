'use client'
import { useActionState } from 'react'
import { inviteEmail, type InviteState } from './actions'
import { PermissionGrid } from './PermissionGrid'

export function InviteForm({ viewerIsAdmin }: { viewerIsAdmin: boolean }) {
    const [state, action, pending] = useActionState<InviteState, FormData>(inviteEmail, {})
    return (
        <form action={action} className="space-y-3 rounded-2xl border border-line bg-ivory p-4 shadow-sm">
            <h2 className="font-display text-lg font-semibold text-forest">Autorizar email (Google)</h2>
            <div className="flex flex-wrap gap-2">
                <input name="email" type="email" required placeholder="persona@gmail.com"
                    className="field mt-0 min-w-64 flex-1" />
                <select name="role" className="field mt-0 w-auto" defaultValue="user" aria-label="Rol">
                    <option value="user">Usuario</option>
                    {viewerIsAdmin && <option value="admin">Administrador</option>}
                </select>
            </div>
            <details className="rounded-xl border border-line bg-paper">
                <summary className="flex min-h-11 cursor-pointer items-center px-3 text-sm font-semibold text-forest">
                    🔑 Permisos (opcional)
                </summary>
                <div className="border-t border-line p-3">
                    <PermissionGrid formMode lockedKeys={viewerIsAdmin ? [] : ['can_manage_users']} />
                </div>
            </details>
            <input name="note" placeholder="Nota (opcional)" className="field mt-0" />
            <div className="flex flex-wrap items-center gap-3">
                <button disabled={pending} className="btn btn-primary">
                    {pending ? 'Guardando…' : 'Autorizar'}
                </button>
                {state.error && <span className="text-sm text-red-600">{state.error}</span>}
                {state.ok && <span className="text-sm text-emerald-700">Autorizado ✔</span>}
            </div>
        </form>
    )
}
