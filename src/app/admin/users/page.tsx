import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import type { AuthorizedEmail, Profile } from '@/types'
import { InviteForm } from './InviteForm'
import { UsersTable } from './UsersTable'
import { removeInvite } from './actions'

export default async function UsersPage() {
    const me = await requireAdmin()
    const supabase = await createClient()

    const [{ data: profiles }, { data: invites }] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('authorized_emails').select('*').order('created_at', { ascending: false }),
    ])

    const registered = new Set((profiles ?? []).map((p) => p.email.toLowerCase()))
    const pending = ((invites ?? []) as AuthorizedEmail[]).filter((i) => !registered.has(i.email))

    return (
        <div className="space-y-8">
            <InviteForm />

            {pending.length > 0 && (
                <section className="space-y-2">
                    <h2 className="font-medium">Invitaciones pendientes (aún no ingresaron)</h2>
                    <ul className="divide-y rounded-xl border text-sm">
                        {pending.map((i) => (
                            <li key={i.email} className="flex items-center justify-between p-3">
                                <span>{i.email} · <code>{i.role}</code></span>
                                <form action={removeInvite.bind(null, i.email)}>
                                    <button className="text-red-600 hover:underline">Quitar</button>
                                </form>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <section className="space-y-2">
                <h2 className="font-medium">Usuarios ({profiles?.length ?? 0})</h2>
                <UsersTable profiles={(profiles ?? []) as Profile[]} currentUserId={me.id} />
            </section>
        </div>
    )
}