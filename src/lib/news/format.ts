// Fechas de las noticias, escritas a mano para que el servidor y el navegador
// produzcan EXACTAMENTE el mismo texto. (Intl con dateStyle/timeStyle varía entre
// la versión de Node y la del navegador, y eso rompía la hidratación de React.)
// Intl solo se usa para pasar a hora de Montevideo; los textos los armamos acá.

const TZ = 'America/Montevideo'

const MONTHS = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

// Partes numéricas (día, mes, año, hora, minuto) en hora de Montevideo
const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
})

function get(iso: string) {
    const p: Record<string, string> = {}
    for (const part of parts.formatToParts(new Date(iso))) p[part.type] = part.value
    const hour = String(Number(p.hour) % 24).padStart(2, '0')
    return {
        day: Number(p.day), month: Number(p.month) - 1, year: p.year,
        time: `${hour}:${String(p.minute).padStart(2, '0')}`,
    }
}

/** "1 de diciembre de 2026, 09:44" */
export function formatNewsDate(iso: string) {
    const d = get(iso)
    return `${d.day} de ${MONTHS[d.month]} de ${d.year}, ${d.time}`
}

/** "1 dic 2026, 09:44" (para comentarios) */
export function formatShortDate(iso: string) {
    const d = get(iso)
    return `${d.day} ${MONTHS[d.month].slice(0, 3)} ${d.year}, ${d.time}`
}
