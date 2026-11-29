import type { TerrainConfig } from '@/types/map'

export const BED_COUNT = 27

export interface BedRect {
    code: string                    // 'C01'..'C27' | 'TOP'
    label: string
    role: 'arm' | 'inner' | 'top'   // brazo de la U, interno, cantero del fondo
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
    const blockW = BED_COUNT * bw + (BED_COUNT - 1) * pw
    const armLen = c.top_bed_thickness_m + c.top_gap_m + c.bed_length_m

    // El cerco es la referencia: arranca en (0,0) y se calcula desde los canteros
    const fenceW = blockW + 2 * c.fence_margin_side_m
    const fenceH = c.fence_margin_top_m + armLen + c.door_gap_m
    const fenceX = 0
    const fenceY = 0

    const blockX = fenceX + c.fence_margin_side_m
    const topY = fenceY + c.fence_margin_top_m
    const innerY = topY + c.top_bed_thickness_m + c.top_gap_m

    const beds: BedRect[] = []
    for (let i = 1; i <= BED_COUNT; i++) {
        const isArm = i === 1 || i === BED_COUNT
        beds.push({
            code: `C${String(i).padStart(2, '0')}`,
            label: String(i),
            role: isArm ? 'arm' : 'inner',
            x: blockX + (i - 1) * (bw + pw),
            y: isArm ? topY : innerY,
            w: bw,
            h: isArm ? armLen : c.bed_length_m,
        })
    }
    beds.push({
        code: 'TOP', label: 'Cantero del fondo', role: 'top',
        x: blockX, y: topY, w: blockW, h: c.top_bed_thickness_m,
    })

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
    return code === 'TOP' ? 'Cantero del fondo' : `Cantero ${Number(code.slice(1))}`
}

/** Límites de una planta dentro del cantero (en metros). */
export function bedLimits(bed: BedRect) {
    return bed.role === 'top'
        ? { maxLateral: bed.h / 2, maxAlong: bed.w }
        : { maxLateral: bed.w / 2, maxAlong: bed.h }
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