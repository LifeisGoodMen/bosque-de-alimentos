'use client'
import { useActionState } from 'react'
import { inviteEmail, type InviteState } from './actions'
import { PERMISSION_KEYS, PERMISSION_META } from '@/types'

export function InviteForm() {
    const [state, action, pending] = useActionState<InviteState, FormData>(inviteEmail, {})
    return (
        <form action={action} className="space-y-3 rounded-2xl border border-line bg-ivory p-4 shadow-sm">
            <h2 className="font-display text-lg font-semibold text-forest">Autorizar email (Google)</h2>
            <div className="flex flex-wrap gap-2">
                <input name="email" type="email" required placeholder="persona@gmail.com"
                    className="field mt-0 min-w-64 flex-1" />
                <select name="role" className="field mt-0 w-auto" defaultValue="user">
                    <option value="user">Usuario</option>
                    <option value="admin">Admin</option>
                </select>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {PERMISSION_KEYS.map((k) => (
                    <label key={k} title={PERMISSION_META[k].description} className="flex min-h-9 items-center gap-1.5">
                        <input type="checkbox" name={k} /> {PERMISSION_META[k].label}
                    </label>
                ))}
            </div>
            <input name="note" placeholder="Nota (opcional)" className="field mt-0" />
            <div className="flex items-center gap-3">
                <button disabled={pending} className="btn btn-primary">
                    {pending ? 'Guardando…' : 'Autorizar'}
                </button>
                {state.error && <span className="text-sm text-red-600">{state.error}</span>}
                {state.ok && <span className="text-sm text-emerald-700">Autorizado ✔</span>}
            </div>
        </form>
    )
}