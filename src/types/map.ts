export interface TerrainConfig {
    id: number
    name: string
    width_m: number
    length_m: number
    fence_color: string
    fence_margin_side_m: number
    fence_margin_top_m: number
    door_gap_m: number
    door_width_m: number
    bed_width_m: number
    bed_length_m: number
    top_bed_thickness_m: number
    path_width_m: number
    top_gap_m: number
    u_bed_width_m: number        // ancho de las cortinas verticales de la U
    u_path_width_m: number       // camino vertical entre las cortinas y los canteros 1 y 27
    bed_color: string
}

export const TERRAIN_NUMERIC_KEYS = [
    'width_m', 'length_m', 'fence_margin_side_m', 'fence_margin_top_m', 'door_gap_m',
    'door_width_m', 'bed_width_m', 'bed_length_m', 'top_bed_thickness_m', 'path_width_m', 'top_gap_m',
    'u_bed_width_m', 'u_path_width_m',
] as const

export interface PlantCategory {
    id: string
    name: string
    sort_order: number
}

// Catálogo: lo que es igual para todas las plantas de una especie
export interface Species {
    id: string
    name: string                    // nombre común
    scientific_name: string | null
    category_id: string | null
    color: string                   // el color del punto en el mapa
    tags: string[]
    notes: string | null
}

export interface SpeciesInput {
    id?: string
    name: string
    scientific_name: string
    category_id: string | null
    color: string
    tags: string[]
    notes: string
}

// Planta individual: solo especie + posición + fecha
export interface Plant {
    id: string
    bed_code: string
    species_id: string
    planted_at: string | null // 'YYYY-MM-DD'
    notes: string | null
    lateral_m: number
    along_m: number
}

export interface PlantInput {
    id?: string
    bed_code: string
    species_id: string
    planted_at: string | null
    notes: string
    lateral_m: number
    along_m: number
}

// Estado del formulario (todo texto, para poder escribir "-0," sin que se rompa)
export interface PlantFormValues {
    id?: string
    bed_code: string
    lateral: string
    along: string
    species_id: string
    planted_at: string
    notes: string
}

export interface Batch {
    id: string
    bed_code: string
    species_id: string
    planted_at: string | null
    notes: string | null
    lines: number            // 1 o 2
    quantity: number         // plantas por línea
    spacing_m: number
    line_gap_m: number
    lateral_m: number        // centro de las líneas
    along_start_m: number    // posición de la primera planta
    removed_slots: number[]  // línea*1000 + posición
}

export interface BatchInput {
    id?: string
    bed_code: string
    species_id: string
    planted_at: string | null
    notes: string
    lines: number
    quantity: number
    spacing_m: number
    line_gap_m: number
    lateral_m: number
    along_start_m: number
}

export interface BatchFormValues {
    id?: string
    bed_code: string
    lines: string
    quantity: string
    spacing: string
    line_gap: string
    lateral: string
    along: string
    species_id: string
    planted_at: string
    notes: string
    // Al crear: 'auto' = según el tipo de cantero; o elegido a mano
    mode: 'auto' | 'lote' | 'individual'
}

export type Sel = { kind: 'plant' | 'batch' | 'pin'; id: string }