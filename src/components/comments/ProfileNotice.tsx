/** Aviso de privacidad que se muestra donde se comenta (muro de visitantes y noticias). */
export function ProfileNotice({ className = '' }: { className?: string }) {
    return (
        <p className={`rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-800 ${className}`}>
            Al comentar se publicará tu <b>nombre y foto de Google</b>. Tu email no se muestra y podés borrar tus comentarios cuando quieras.
        </p>
    )
}
