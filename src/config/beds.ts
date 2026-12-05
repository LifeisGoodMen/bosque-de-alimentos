/**
 * TIPOS DE CANTERO
 * -----------------------------------------------------------------------------
 * Cada cantero puede ser de un tipo. El tipo define:
 *   - cómo se cargan las plantas por defecto ("lote" o "individuales")
 *   - qué etiqueta se muestra al tocar el cantero
 *
 * Para asignar el tipo de un cantero, agregalo en BED_TYPE_BY_CODE.
 * Los códigos son C01 … C27 y TOP (el cantero del fondo).
 * Los canteros que no estén en la lista usan DEFAULT_BED_TYPE.
 */

export type BedType = 'servicio' | 'bosque' | 'produccion'

export const BED_TYPES: Record<BedType, { label: string; loadMode: 'lote' | 'individual' }> = {
    servicio: { label: 'Servicio', loadMode: 'individual' },
    bosque: { label: 'Bosque Comestible', loadMode: 'individual' },
    produccion: { label: 'Producción', loadMode: 'lote' },
}

export const DEFAULT_BED_TYPE: BedType = 'bosque'

export const BED_TYPE_BY_CODE: Record<string, BedType> = {
    // Ejemplos (descomentá y ajustá cuando tengas el planning):
    // C01: 'servicio',
    // C02: 'bosque',
    C10: 'produccion',
}

export const bedTypeOf = (code: string): BedType => BED_TYPE_BY_CODE[code] ?? DEFAULT_BED_TYPE
