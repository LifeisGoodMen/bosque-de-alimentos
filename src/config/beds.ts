/**
 * TIPOS DE CANTERO
 * -----------------------------------------------------------------------------
 * Cada cantero puede ser de un tipo. El tipo define:
 *   - cómo se cargan las plantas por defecto ("lote" o "individuales")
 *   - qué etiqueta se muestra al tocar el cantero
 *
 * Los 27 canteros numerados (C01…C27) se numeran de derecha a izquierda: el 1
 * queda pegado a la cortina NOR-ESTE y el 27 a la SUR-OESTE. Su tipo sigue un
 * patrón que se repite cada 5 canteros:
 *   1, 6, 11, 16, 21, 26 → agrofloresta
 *   2, 7, 12, 17, 22, 27 → servicio
 *   el resto             → producción
 *
 * Los brazos de la U invertida son cortinas de viento y no llevan número:
 *   ARM_NE (derecha, NOR-ESTE), TOP (horizontal, NOR-OESTE) y ARM_SO (izquierda, SUR-OESTE).
 */

export type BedType = 'agrofloresta' | 'servicio' | 'produccion' | 'cortina'

export const BED_TYPES: Record<BedType, { label: string; loadMode: 'lote' | 'individual' }> = {
    agrofloresta: { label: 'Agrofloresta', loadMode: 'individual' },
    servicio: { label: 'Servicio', loadMode: 'individual' },
    produccion: { label: 'Producción', loadMode: 'lote' },
    cortina: { label: 'Cortina de viento', loadMode: 'individual' },
}

export const DEFAULT_BED_TYPE: BedType = 'produccion'

/** Cantidad de canteros numerados dentro de la U (debe coincidir con BED_COUNT de lib/map/layout.ts). */
export const NUMBERED_BED_COUNT = 27

/** Tipo según el número de cantero: el patrón se repite cada 5 (1 agrofloresta, 2 servicio, 3-5 producción). */
export const bedTypeOfNumber = (n: number): BedType => {
    const pos = n % 5
    if (pos === 1) return 'agrofloresta'
    if (pos === 2) return 'servicio'
    return 'produccion'
}

export const BED_TYPE_BY_CODE: Record<string, BedType> = {
    ...Object.fromEntries(
        Array.from({ length: NUMBERED_BED_COUNT }, (_, i) => [
            `C${String(i + 1).padStart(2, '0')}`,
            bedTypeOfNumber(i + 1),
        ])
    ),
    // Cortinas de viento de la U invertida (sin número)
    ARM_NE: 'cortina',
    TOP: 'cortina',
    ARM_SO: 'cortina',
}

export const bedTypeOf = (code: string): BedType => BED_TYPE_BY_CODE[code] ?? DEFAULT_BED_TYPE
