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
            className="min-h-12 w-full rounded-xl bg-forest px-5 text-base font-semibold text-white hover:bg-emerald-800"
        >
            Continuar con Google
        </button>
    )
}