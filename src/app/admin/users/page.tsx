import { requireUserManager } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import type { AuthorizedEmail, Profile } from '@/types'
import { InviteForm } from './InviteForm'
import { UsersTable } from './UsersTable'
import { removeInvite } from './actions'

export default async function UsersPage() {
    const me = await requireUserManager()
    const supabase = await createClient()

    const [{ data: profiles }, { data: invites }] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('authorized_emails').select('*').order('created_at', { ascending: false }),
    ])

    const registered = new Set((profiles ?? []).map((p) => p.email.toLowerCase()))
    const pending = ((invites ?? []) as AuthorizedEmail[]).filter((i) => !registered.has(i.email))

    return (
        <div className="space-y-8">
            <InviteForm viewerIsAdmin={me.role === 'admin'} />

            {pending.length > 0 && (
                <section className="space-y-2">
                    <h2 className="font-display text-lg font-semibold text-forest">Invitaciones pendientes (aún no ingresaron)</h2>
                    <ul className="divide-y divide-line rounded-2xl border border-line bg-ivory text-sm">
                        {pending.map((i) => (
                            <li key={i.email} className="flex items-center justify-between p-3">
                                <span>{i.email} · <code>{i.role}</code></span>
                                <form action={removeInvite.bind(null, i.email)}>
                                    <button className="min-h-9 font-semibold text-red-600 hover:underline">Quitar</button>
                                </form>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <section className="space-y-2">
                <h2 className="font-display text-lg font-semibold text-forest">Usuarios ({profiles?.length ?? 0})</h2>
                <UsersTable profiles={(profiles ?? []) as Profile[]} currentUserId={me.id} viewerIsAdmin={me.role === 'admin'} />
            </section>
        </div>
    )
}