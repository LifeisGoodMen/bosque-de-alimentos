import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Términos de servicio',
  description: 'Condiciones de uso de Bosque de Alimentos.',
}

const UPDATED = '12 de diciembre de 2026'

export default function TerminosPage() {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 px-4 pb-16 pt-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="flex min-h-11 items-center rounded-full border border-forest px-4 text-sm font-semibold text-forest hover:bg-emerald-50"
        >
          ← Inicio
        </Link>
        <Link href="/privacidad" className="text-sm font-semibold text-forest underline">
          Política de privacidad
        </Link>
      </div>

      <header className="space-y-2">
        <h1 className="font-display text-3xl font-semibold leading-tight">Términos de servicio</h1>
        <p className="text-sm text-stone-600">Última actualización: {UPDATED}</p>
      </header>

      <div className="space-y-6 rounded-2xl border border-line bg-ivory p-5 text-[15px] leading-relaxed text-ink shadow-sm">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">1. Uso de la aplicación</h2>
          <p>
            Bosque de Alimentos es una aplicación comunitaria para gestionar un bosque de alimentos
            agroecológico. Al usarla aceptás estos términos. Si no estás de acuerdo, no uses la app.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">2. Cuentas y roles</h2>
          <p>
            Para comentar o administrar necesitás ingresar con una cuenta de Google. Las cuentas
            tienen roles (visitante, editor o administrador) que definen qué acciones podés realizar.
            El acceso y los permisos los asigna el equipo administrador del proyecto.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">3. Comentarios y contenido</h2>
          <p>Te comprometés a publicar contenido respetuoso y veraz. No está permitido:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>publicar datos personales de terceros sin su consentimiento;</li>
            <li>publicar contenido ofensivo, discriminatorio o ilegal;</li>
            <li>intentar dañar el funcionamiento de la app o de sus datos.</li>
          </ul>
          <p>
            Nos reservamos el derecho de moderar o eliminar contenido y de suspender cuentas que
            incumplan estas reglas.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">4. Propiedad del contenido</h2>
          <p>
            El contenido que publicás sigue siendo tuyo. Al publicarlo nos autorizás a mostrarlo
            dentro de la app. Las fotos, los datos del mapa y las novedades del proyecto son del
            proyecto y de la comunidad.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">5. Disponibilidad y garantías</h2>
          <p>
            La app se ofrece &quot;tal cual&quot; y &quot;según disponibilidad&quot;. No garantizamos que esté libre
            de errores o interrupciones. La información del mapa y de las tareas es de referencia para
            la comunidad.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">6. Cambios</h2>
          <p>
            Podemos actualizar estos términos. La versión vigente es la publicada en esta página, con
            la fecha de última actualización indicada arriba.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">7. Contacto</h2>
          <p>
            Para consultas sobre estos términos, escribinos a través de la sección <b>Comentarios</b>{' '}
            de la app.
          </p>
        </section>
      </div>
    </main>
  )
}
