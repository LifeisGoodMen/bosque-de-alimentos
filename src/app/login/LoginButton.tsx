'use client'
import { createClient } from '@/lib/supabase/client'

export function LoginButton({ next }: { next: string }) {
    const signIn = async () => {
        const supabase = createClient()
        await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
        })
    }
    return (
        <button
            onClick={signIn}
            className="rounded-lg bg-emerald-700 px-5 py-2.5 font-medium text-white hover:bg-emerald-800"
        >
            Continuar con Google
        </button>
    )
}