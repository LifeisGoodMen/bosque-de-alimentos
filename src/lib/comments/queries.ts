import { createClient } from '@/lib/supabase/server'
import type { VisitorComment } from '@/types/comments'

export async function getComments(): Promise<VisitorComment[]> {
    const supabase = await createClient()
    const { data, error } = await supabase
        .from('visitor_comments')
        .select('id, author_id, author_name, author_avatar, body, created_at')
        .order('created_at', { ascending: false })
        .limit(200)
    if (error) throw new Error(error.message)
    return (data ?? []) as VisitorComment[]
}