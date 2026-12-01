export interface NewsPost {
    id: string
    title: string | null
    body: string
    created_at: string
    comment_count: number   // solo comentarios de visitantes (no cuenta las respuestas del Bosque)
}
