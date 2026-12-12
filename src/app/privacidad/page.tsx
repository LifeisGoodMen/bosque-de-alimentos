import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Política de privacidad',
  description: 'Cómo tratamos tus datos en Bosque de Alimentos.',
}

const UPDATED = '12 de diciembre de 2026'

export default function PrivacidadPage() {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 px-4 pb-16 pt-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="flex min-h-11 items-center rounded-full border border-forest px-4 text-sm font-semibold text-forest hover:bg-emerald-50"
        >
          ← Inicio
        </Link>
        <Link href="/terminos" className="text-sm font-semibold text-forest underline">
          Términos de servicio
        </Link>
      </div>

      <header className="space-y-2">
        <h1 className="font-display text-3xl font-semibold leading-tight">Política de privacidad</h1>
        <p className="text-sm text-stone-600">Última actualización: {UPDATED}</p>
      </header>

      <div className="space-y-6 rounded-2xl border border-line bg-ivory p-5 text-[15px] leading-relaxed text-ink shadow-sm">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">1. Quiénes somos</h2>
          <p>
            Bosque de Alimentos es una aplicación comunitaria para gestionar un bosque de alimentos
            agroecológico: su mapa, sus tareas, sus novedades y los comentarios de quienes lo visitan.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">2. Qué datos recopilamos</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <b>Datos de tu cuenta de Google.</b> Al ingresar con Google recibimos tu nombre, tu
              dirección de correo electrónico y tu foto de perfil. No accedemos a tu contraseña ni a
              otros datos de tu cuenta.
            </li>
            <li>
              <b>Contenido que creás.</b> Los comentarios que publicás y, si tenés un rol de
              administración, las novedades, tareas y datos del mapa (plantas y lotes) que cargues.
            </li>
            <li>
              <b>Datos técnicos mínimos.</b> Cookies de sesión necesarias para mantenerte identificado
              mientras usás la app.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">3. Para qué los usamos</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Permitirte ingresar y reconocer tu cuenta y tu rol (visitante, editor o administrador).</li>
            <li>Mostrar tu nombre junto a los comentarios que publicás.</li>
            <li>Mantener actualizados el mapa, las tareas y las noticias del bosque.</li>
            <li>Moderar el contenido y mantener la seguridad de la app.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">4. Con quién los compartimos</h2>
          <p>No vendemos ni alquilamos tus datos. Usamos proveedores técnicos que los procesan por nosotros:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li><b>Google</b>: inicio de sesión con tu cuenta.</li>
            <li><b>Supabase</b>: base de datos y autenticación.</li>
            <li><b>Vercel</b>: alojamiento del sitio.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">5. Cookies</h2>
          <p>
            Usamos únicamente cookies técnicas de sesión, necesarias para que el inicio de sesión
            funcione. No usamos cookies publicitarias ni de seguimiento de terceros.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">6. Cuánto tiempo los guardamos</h2>
          <p>
            Conservamos tus datos mientras tu cuenta esté activa o mientras sean necesarios para el
            funcionamiento de la app. Si pedís la eliminación de tu cuenta, borramos tus datos
            personales y tu contenido asociado, salvo lo que debamos conservar por obligación legal.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">7. Tus derechos</h2>
          <p>
            Podés solicitar el acceso, la rectificación o la eliminación de tus datos personales
            (Ley 25.326 de Protección de Datos Personales, Argentina). Para hacerlo, escribinos a
            través de la sección <b>Comentarios</b> de la app o al correo del equipo administrador.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-forest">8. Cambios en esta política</h2>
          <p>
            Si modificamos esta política, actualizaremos la fecha de arriba y publicaremos la nueva
            versión en esta misma página.
          </p>
        </section>
      </div>
    </main>
  )
}
