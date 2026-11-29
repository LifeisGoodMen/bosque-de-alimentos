export type TaskStatus = 'not_started' | 'in_progress' | 'in_review' | 'completed'

export interface TaskPin {
    id: string
    bed_code: string
    lateral_m: number
    along_m: number
}

export interface Task {
    id: string
    title: string
    description: string
    tools: string | null
    start_date_min: string | null   // 'YYYY-MM-DD'
    end_date_max: string | null
    alert_days: number
    is_priority: boolean
    status: TaskStatus
    pin: TaskPin | null             // el pin ya resuelto (viene de map_pins)
    submitted_at: string | null
    submitted_by: string | null
    approved_at: string | null
    created_at: string
}

export interface TaskAccess {
    view: boolean     // ver tareas y pines
    execute: boolean  // pasar a En proceso / enviar a revisión
    manage: boolean   // crear, editar, eliminar, aprobar, mover pines
}

export interface PinFormValues {
    taskId: string
    bed_code: string   // vacío hasta que se toca el mapa
    lateral: string
    along: string
}