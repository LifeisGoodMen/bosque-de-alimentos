import type { TerrainConfig } from '@/types/map'

export const BED_COUNT = 27

export interface BedRect {
    code: string                    // 'C01'..'C27' | 'ARM_NE' | 'ARM_SO' | 'TOP'
    label: string
    role: 'arm' | 'inner' | 'top'   // cortina vertical de la U, cantero numerado, cortina horizontal
    side?: 'ne' | 'so' | 'no'       // solo en las cortinas: NOR-ESTE, SUR-OESTE, NOR-OESTE
    x: number; y: number            // esquina superior izquierda (m), y crece hacia abajo
    w: number; h: number
}

export interface Layout {
    terrain: { w: number; h: number }
    fence: { x: number; y: number; w: number; h: number }
    door: { x1: number; x2: number; y: number }
    beds: BedRect[]
    warnings: string[]
}

export function computeLayout(c: TerrainConfig): Layout {
    const bw = c.bed_width_m
    const pw = c.path_width_m
    // La U es más grande que el resto: cortinas más anchas y caminos laterales más amplios
    const armW = c.u_bed_width_m || 1.8
    const sideGap = c.u_path_width_m || 1.2
    const innerBlockW = BED_COUNT * bw + (BED_COUNT - 1) * pw
    const blockW = 2 * armW + 2 * sideGap + innerBlockW
    const armLen = c.top_bed_thickness_m + c.top_gap_m + c.bed_length_m

    // El cerco es la referencia: arranca en (0,0) y se calcula desde los canteros
    const fenceW = blockW + 2 * c.fence_margin_side_m
    const fenceH = c.fence_margin_top_m + armLen + c.door_gap_m
    const fenceX = 0
    const fenceY = 0

    const blockX = fenceX + c.fence_margin_side_m
    const topY = fenceY + c.fence_margin_top_m
    const innerY = topY + c.top_bed_thickness_m + c.top_gap_m
    const innerX = blockX + armW + sideGap

    const beds: BedRect[] = []
    // Canteros numerados de derecha a izquierda: 1 = junto a la cortina NOR-ESTE, 27 = junto a la SUR-OESTE
    for (let i = 1; i <= BED_COUNT; i++) {
        beds.push({
            code: `C${String(i).padStart(2, '0')}`,
            label: String(i),
            role: 'inner',
            x: innerX + (BED_COUNT - i) * (bw + pw),
            y: innerY,
            w: bw,
            h: c.bed_length_m,
        })
    }
    // Cortinas de viento de la U invertida: no llevan número
    beds.push(
        {
            code: 'ARM_NE', label: 'Cortina NOR-ESTE', role: 'arm', side: 'ne',
            x: blockX + blockW - armW, y: topY, w: armW, h: armLen,
        },
        {
            code: 'ARM_SO', label: 'Cortina SUR-OESTE', role: 'arm', side: 'so',
            x: blockX, y: topY, w: armW, h: armLen,
        },
        {
            code: 'TOP', label: 'Cortina NOR-OESTE', role: 'top', side: 'no',
            x: blockX, y: topY, w: blockW, h: c.top_bed_thickness_m,
        },
    )

    const cx = fenceX + fenceW / 2
    const fenceBottom = fenceY + fenceH

    const warnings: string[] = []
    if (c.door_width_m > fenceW) warnings.push('La puerta es más ancha que el cerco.')

    return {
        terrain: { w: fenceW, h: fenceH },
        fence: { x: fenceX, y: fenceY, w: fenceW, h: fenceH },
        door: { x1: cx - c.door_width_m / 2, x2: cx + c.door_width_m / 2, y: fenceBottom },
        beds,
        warnings,
    }
}

/**
 * Convierte una posición relativa al cantero a metros del terreno (para plantas, paso 2C).
 *  - Canteros verticales: along = 0 en el extremo de la puerta; lateral + = derecha.
 *  - Cantero del fondo: along = 0 en el extremo izquierdo; lateral + = hacia la puerta.
 */
export function bedPointToTerrain(bed: BedRect, lateral_m: number, along_m: number) {
    if (bed.role === 'top') return { x: bed.x + along_m, y: bed.y + bed.h / 2 + lateral_m }
    return { x: bed.x + bed.w / 2 + lateral_m, y: bed.y + bed.h - along_m }
}


export function bedLabel(code: string) {
    if (code === 'ARM_NE') return 'Cortina de viento NOR-ESTE'
    if (code === 'ARM_SO') return 'Cortina de viento SUR-OESTE'
    if (code === 'TOP') return 'Cortina de viento NOR-OESTE'
    return `Cantero ${Number(code.slice(1))}`
}


/** Radio visual de una planta (m). Los límites dejan este margen para que el punto no se salga del cantero. */
export const PLANT_R = 0.12

/** Límites de una planta dentro del cantero (en metros). */
export function bedLimits(bed: BedRect) {
    const half = (bed.role === 'top' ? bed.h : bed.w) / 2
    return {
        maxLateral: Math.max(0, half - PLANT_R),
        maxAlong: bed.role === 'top' ? bed.w : bed.h,
    }
}

export function bedContains(b: BedRect, x: number, y: number) {
    return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h
}

/** Cantero bajo un punto. El del fondo tiene prioridad donde se superpone con los brazos de la U. */
export function findBedAt(beds: BedRect[], x: number, y: number) {
    return beds.find((b) => b.role === 'top' && bedContains(b, x, y)) ?? beds.find((b) => bedContains(b, x, y))
}

/** Inversa de bedPointToTerrain: metros del terreno → (lateral, along) del cantero. */
export function terrainPointToBed(bed: BedRect, x: number, y: number) {
    if (bed.role === 'top') return { lateral: y - (bed.y + bed.h / 2), along: x - bed.x }
    return { lateral: x - (bed.x + bed.w / 2), along: bed.y + bed.h - y }
}

/** Radio del punto: máx. PLANT_R, y nunca más del 40 % de la separación (para que no se pisen). */
export function plantRadius(spacing?: number) {
    return spacing ? Math.max(0.04, Math.min(PLANT_R, spacing * 0.4)) : PLANT_R
}

export interface BatchGeom {
    lines: number
    quantity: number
    spacing_m: number
    line_gap_m: number
    lateral_m: number
    along_start_m: number
}

/** Hueco de una planta de lote: estable aunque cambie la cantidad. */
export const slotId = (line: number, pos: number) => line * 1000 + pos

/** Todas las posiciones del lote (incluye las quitadas; se filtran con removed_slots). */
export function batchSlots(g: BatchGeom) {
    const out: { slot: number; lateral: number; along: number }[] = []
    for (let l = 0; l < g.lines; l++) {
        const lateral = g.lateral_m + (l - (g.lines - 1) / 2) * g.line_gap_m
        for (let p = 0; p < g.quantity; p++) {
            out.push({ slot: slotId(l, p), lateral, along: g.along_start_m + p * g.spacing_m })
        }
    }
    return out
}

export function batchBounds(g: BatchGeom) {
    const half = ((g.lines - 1) * g.line_gap_m) / 2
    return {
        latMin: g.lateral_m - half,
        latMax: g.lateral_m + half,
        alongMin: g.along_start_m,
        alongMax: g.along_start_m + (g.quantity - 1) * g.spacing_m,
    }
}

const f2 = (n: number) => (Math.round(n * 100) / 100).toString().replace('.', ',')

/** null si el lote entra en el cantero; si no, el motivo. */
export function batchFitError(bed: BedRect, g: BatchGeom): string | null {
    const lim = bedLimits(bed)
    const b = batchBounds(g)
    if (Math.max(Math.abs(b.latMin), Math.abs(b.latMax)) > lim.maxLateral + 1e-6) {
        return `Las líneas se salen del cantero (lateral máximo ±${f2(lim.maxLateral)} m)`
    }
    if (b.alongMin < -1e-6) return 'El inicio no puede ser negativo'
    if (b.alongMax > lim.maxAlong + 1e-6) {
        return `El tramo termina a ${f2(b.alongMax)} m y el cantero mide ${f2(lim.maxAlong)} m`
    }
    return null
}
/**
 * Pines de tareas: posición en metros desde el centro de la puerta.
 *   x: + a la derecha / − a la izquierda      y: + hacia el fondo / − hacia la calle
 */
export function pinToTerrain(layout: Layout, x_m: number, y_m: number) {
  return { x: (layout.door.x1 + layout.door.x2) / 2 + x_m, y: layout.door.y - y_m }
}

export function terrainToPin(layout: Layout, x: number, y: number) {
  return { x: x - (layout.door.x1 + layout.door.x2) / 2, y: layout.door.y - y }
}
