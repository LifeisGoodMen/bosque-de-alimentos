export interface NewsPost {
    id: string
    title: string | null
    body: string
    created_at: string
    comment_count: number   // solo comentarios de visitantes (no cuenta las respuestas del Bosque)
}

export interface NewsReply {
    id: string
    body: string
    created_at: string
}

export interface NewsComment {
    id: string
    author_id: string
    author_name: string | null
    author_avatar: string | null
    body: string
    created_at: string
    reply: NewsReply | null   // una sola respuesta institucional por comentario
}
