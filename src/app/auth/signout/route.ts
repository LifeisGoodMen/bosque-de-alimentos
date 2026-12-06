import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
    const supabase = await createClient()
    await supabase.auth.signOut()

    const { origin } = new URL(request.url)
    const forwardedHost = request.headers.get('x-forwarded-host')
    const forwardedProto = request.headers.get('x-forwarded-proto') ?? 'https'
    const baseUrl = forwardedHost ? `${forwardedProto}://${forwardedHost}` : origin

    return NextResponse.redirect(new URL('/', baseUrl), { status: 303 })
}