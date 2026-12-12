'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Batch, Plant, Sel, Species, TerrainConfig } from '@/types/map'
import { BED_TYPES, BED_TYPE_BY_CODE } from '@/config/beds'
import {
    batchBounds, batchSlots, bedLimits, bedPointToTerrain, computeLayout, findBedAt,
    pinToTerrain, plantRadius, terrainPointToBed, terrainToPin, type BedRect,
} from '@/lib/map/layout'

type View = { k: number; tx: number; ty: number } // k = píxeles por metro
export interface Draft { bedCode: string; lateral: number; along: number }
export interface PinMark {
    taskId: string; x_m: number; y_m: number   // metros desde el centro de la puerta
    color: string; star: boolean
}

interface Props {
    config: TerrainConfig
    plants: Plant[]
    batches: Batch[]
    pins: PinMark[]
    species: Species[]
    selected: Sel | null
    onSelect: (s: Sel | null) => void
    dimmed: Set<string>                 // ids atenuados por los filtros
    placing: boolean                    // formulario abierto: los clics ubican el marcador
    draft: Draft | null                 // ancla del marcador provisional
    draftPoints: { x: number; y: number }[]
    draftR: number
    draftColor: string
    placingPin: boolean                 // modo "ubicar pin": los clics ubican el pin en cualquier punto
    pinDraft: { x: number; y: number } | null   // pin provisional (metros desde la puerta)
    onPinMove: (x: number, y: number) => void
    hiddenId: string | null             // planta o lote en edición
    hiddenPinId: string | null          // pin que se está moviendo
    focusTaskId: string | null          // pin sobre el que se centra al abrir
    removeMode: boolean                 // quitar plantas sueltas del lote seleccionado
    onToggleSlot: (batchId: string, slot: number) => void
    onDraftMove: (d: Draft) => void
    children?: React.ReactNode
}

const fmt = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const round2 = (n: number) => Math.round(n * 100) / 100

function bedTitle(b: BedRect) {
    if (b.role === 'arm') {
        return b.side === 'ne'
            ? 'Cortina de viento NOR-ESTE (brazo derecho de la U)'
            : 'Cortina de viento SUR-OESTE (brazo izquierdo de la U)'
    }
    if (b.role === 'top') return 'Cortina de viento NOR-OESTE (U invertida)'
    return `Cantero ${Number(b.code.slice(1))}`
}

/** Pin dibujado en píxeles con la punta en (0,0). El padre lo escala con 1/zoom. */
function PinShape({ color, star, selected, dashed }: {
    color: string; star?: boolean; selected?: boolean; dashed?: boolean
}) {
    return (
        <>
            <path
                d="M0 0 C-6 -10 -12 -14 -12 -22 A12 12 0 0 1 12 -22 C12 -14 6 -10 0 0 Z"
                fill={color} fillOpacity={dashed ? 0.85 : 1}
                stroke={selected ? 'var(--select)' : dashed ? 'var(--ink)' : 'var(--ivory)'}
                strokeWidth={selected ? 3 : 2}
                strokeDasharray={dashed ? '4 3' : undefined}
            />
            {star ? (
                <text y={-17.5} textAnchor="middle" fontSize={13} fill="var(--ivory)" pointerEvents="none">★</text>
            ) : (
                <circle cy={-22} r={4.5} fill="var(--ivory)" pointerEvents="none" />
            )}
        </>
    )
}

/** Brújula fija sobre el mapa: en el dibujo el norte queda hacia la esquina superior derecha. */
function Compass() {
    return (
        <div aria-hidden
            className="pointer-events-none absolute right-2 top-[13.75rem] z-10 grid h-11 w-11 place-items-center rounded-full border border-line bg-ivory/85 shadow-sm">
            <svg viewBox="-20 -20 40 40" className="h-9 w-9">
                <g transform="rotate(45)">
                    <path d="M0 -14 L3.6 0 L0 3 L-3.6 0 Z" fill="var(--tomato)" stroke="var(--ivory)" strokeWidth="0.9" />
                    <path d="M0 14 L3.6 0 L0 -3 L-3.6 0 Z" fill="var(--muted)" stroke="var(--ivory)" strokeWidth="0.9" />
                    <text y="-15.5" fontSize="7" fontWeight={700} textAnchor="middle" fill="var(--ink)">N</text>
                </g>
            </svg>
        </div>
    )
}

export function TerrainMap({
    config, plants, batches, pins, species, selected, onSelect, dimmed,
    placing, draft, draftPoints, draftR, draftColor, placingPin, pinDraft, onPinMove, hiddenId, hiddenPinId,
    focusTaskId, removeMode, onToggleSlot, onDraftMove, children,
}: Props) {
    const layout = useMemo(() => computeLayout(config), [config])
    const bedByCode = useMemo(() => new Map(layout.beds.map((b) => [b.code, b])), [layout])
    const speciesColor = useMemo(() => new Map(species.map((sp) => [sp.id, sp.color])), [species])
    const removedSets = useMemo(() => new Map(batches.map((b) => [b.id, new Set(b.removed_slots)])), [batches])

    // Punto del pin sobre el que se centra el mapa al abrir (?tarea=)
    const focusPt = useMemo(() => {
        if (!focusTaskId) return null
        const p = pins.find((x) => x.taskId === focusTaskId)
        return p ? pinToTerrain(layout, p.x_m, p.y_m) : null
    }, [focusTaskId, pins, layout])

    const wrapRef = useRef<HTMLDivElement>(null)
    const [view, setView] = useState<View | null>(null)
    const [selectedBedCode, setSelectedBedCode] = useState<string | null>(null)
    const drag = useRef<{ x: number; y: number } | null>(null)
    const moved = useRef(false)
    const markerDrag = useRef(false)
    const focusRef = useRef<{ x: number; y: number } | null>(null)
    const focusInit = useRef(false)

    const fit = useCallback(() => {
        const el = wrapRef.current
        if (!el) return
        const { width, height } = el.getBoundingClientRect()
        const f = focusRef.current
        if (f) {
            // Enfocado en un pin; en el teléfono queda en la parte alta, para que el panel inferior no lo tape
            const k = clamp(width / 10, 20, 80)
            const cy = width < 640 ? height * 0.25 : height / 2
            setView({ k, tx: width / 2 - f.x * k, ty: cy - f.y * k })
            return
        }
        const pad = 3
        const k = Math.min(width / (layout.fence.w + pad * 2), height / (layout.fence.h + pad * 2))
        setView({ k, tx: (width - layout.fence.w * k) / 2, ty: (height - layout.fence.h * k) / 2 })
    }, [layout.fence.w, layout.fence.h])

    const fitAll = () => { focusRef.current = null; fit() }

    useEffect(() => {
        if (!focusInit.current) { focusInit.current = true; focusRef.current = focusPt }
        fit()
        const el = wrapRef.current
        if (!el) return
        const ro = new ResizeObserver(() => fit())
        ro.observe(el)
        return () => ro.disconnect()
    }, [fit, focusPt])

    const zoomAt = useCallback((mx: number, my: number, factor: number) => {
        focusRef.current = null
        setView((v) => {
            if (!v) return v
            const k = clamp(v.k * factor, 2, 300)
            const r = k / v.k
            return { k, tx: mx - (mx - v.tx) * r, ty: my - (my - v.ty) * r }
        })
    }, [])

    useEffect(() => {
        const el = wrapRef.current
        if (!el) return
        const onWheel = (e: WheelEvent) => {
            if ((e.target as HTMLElement).closest('[data-no-zoom]')) return
            e.preventDefault()
            const r = el.getBoundingClientRect()
            zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.15 : 1 / 1.15)
        }
        el.addEventListener('wheel', onWheel, { passive: false })
        return () => el.removeEventListener('wheel', onWheel)
    }, [zoomAt])

    const zoomCenter = (factor: number) => {
        const el = wrapRef.current
        if (el) zoomAt(el.clientWidth / 2, el.clientHeight / 2, factor)
    }

    const toTerrain = (clientX: number, clientY: number) => {
        const el = wrapRef.current
        if (!el || !view) return null
        const r = el.getBoundingClientRect()
        return { x: (clientX - r.left - view.tx) / view.k, y: (clientY - r.top - view.ty) / view.k }
    }

    // Ubica el marcador; si cae cerca del borde, se ajusta hacia adentro del cantero
    const placeAt = (clientX: number, clientY: number) => {
        const p = toTerrain(clientX, clientY)
        if (!p) return
        if (placingPin) {
            // Pin libre: cualquier punto del mapa, también fuera del cerco
            const pin = terrainToPin(layout, p.x, p.y)
            onPinMove(round2(clamp(pin.x, -500, 500)), round2(clamp(pin.y, -500, 500)))
            return
        }
        const bed = findBedAt(layout.beds, p.x, p.y)
        if (!bed) return
        const raw = terrainPointToBed(bed, p.x, p.y)
        const lim = bedLimits(bed)
        onDraftMove({
            bedCode: bed.code,
            lateral: round2(clamp(raw.lateral, -lim.maxLateral, lim.maxLateral)),
            along: round2(clamp(raw.along, 0, lim.maxAlong)),
        })
    }

    const onPointerDown = (e: React.PointerEvent) => {
        drag.current = { x: e.clientX, y: e.clientY }
        moved.current = false
    }
    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (markerDrag.current) {
            moved.current = true
            placeAt(e.clientX, e.clientY)
            return
        }
        if (!drag.current) return
        const dx = e.clientX - drag.current.x
        const dy = e.clientY - drag.current.y
        if (!moved.current) {
            if (Math.hypot(dx, dy) < 4) return
            moved.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
        }
        focusRef.current = null
        drag.current = { x: e.clientX, y: e.clientY }
        setView((v) => (v ? { ...v, tx: v.tx + dx, ty: v.ty + dy } : v))
    }
    const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        markerDrag.current = false
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
        drag.current = null
    }

    const selectedBed = selectedBedCode ? bedByCode.get(selectedBedCode) : undefined
    const { fence, door } = layout
    const numberedCount = layout.beds.filter((b) => b.role === 'inner').length
    const draftBed = draft ? bedByCode.get(draft.bedCode) : undefined
    const anchor = draft && draftBed ? bedPointToTerrain(draftBed, draft.lateral, draft.along) : null
    const pinAnchor = pinDraft ? pinToTerrain(layout, pinDraft.x, pinDraft.y) : null

    // Radio mínimo en pantalla (2 px) para que los puntos no desaparezcan al alejar el zoom
    const rr = (r: number) => Math.max(r, view ? 2 / view.k : 0.05)

    // Clic sobre un elemento del mapa: ubica el marcador (si hay formulario) o ejecuta la acción
    const handle = (e: React.MouseEvent, action: () => void) => {
        e.stopPropagation()
        if (moved.current) return
        if (placing || placingPin) placeAt(e.clientX, e.clientY)
        else action()
    }

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
            {layout.warnings.map((w) => (
                <p key={w} className="rounded bg-amber-50 p-2 text-sm text-amber-800">{w}</p>
            ))}

            <div
                ref={wrapRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onClick={(e) => {
                    if (moved.current) return
                    if (placingPin) { placeAt(e.clientX, e.clientY); return }
                    setSelectedBedCode(null)
                    onSelect(null)
                }}
                className="relative min-h-[320px] flex-1 cursor-grab touch-none select-none overflow-hidden rounded-2xl border border-line bg-grass text-ink shadow-sm active:cursor-grabbing"
            >
                {view && (
                    <svg className="absolute inset-0 h-full w-full">
                        <g transform={`translate(${view.tx} ${view.ty}) scale(${view.k})`}>
                            {/* Cerco rojo, con hueco para la puerta (abajo al centro) */}
                            <path
                                d={`M ${door.x1} ${door.y} L ${fence.x} ${door.y} L ${fence.x} ${fence.y}
                    L ${fence.x + fence.w} ${fence.y} L ${fence.x + fence.w} ${door.y} L ${door.x2} ${door.y}`}
                                fill="none" stroke={config.fence_color} strokeWidth={3}
                                vectorEffect="non-scaling-stroke" strokeLinejoin="round"
                            />
                            <circle cx={door.x1} cy={door.y} r={0.2} fill={config.fence_color} />
                            <circle cx={door.x2} cy={door.y} r={0.2} fill={config.fence_color} />
                            <text x={(door.x1 + door.x2) / 2} y={door.y + 1} fontSize={0.7} textAnchor="middle" fill={config.fence_color}>
                                Puerta
                            </text>

                            {/* Capa 1: contornos. Capa 2: rellenos (tapan los bordes internos de la U) */}
                            {layout.beds.map((b) => (
                                <rect key={`o-${b.code}`} x={b.x} y={b.y} width={b.w} height={b.h}
                                    fill="none" stroke="var(--bed-edge)" strokeWidth={2} vectorEffect="non-scaling-stroke"
                                    pointerEvents="none" />
                            ))}
                            {layout.beds.map((b) => (
                                <rect key={`f-${b.code}`} x={b.x} y={b.y} width={b.w} height={b.h}
                                    fill={b.role === 'inner' ? config.bed_color : 'var(--curtain-fill)'}
                                    className={placing || placingPin ? 'cursor-crosshair' : 'cursor-pointer'}
                                    onClick={(e) => handle(e, () => setSelectedBedCode(b.code))} />
                            ))}

                            {/* Nombres de las cortinas de viento de la U (no llevan número) */}
                            {layout.beds.filter((b) => b.role !== 'inner').map((b) =>
                                b.role === 'top' ? (
                                    <text key={`n-${b.code}`} x={b.x + b.w / 2} y={b.y + b.h / 2 + 0.2} fontSize={0.6}
                                        letterSpacing={0.15} textAnchor="middle" fill="var(--bark)" pointerEvents="none">
                                        CORTINA NOR-OESTE
                                    </text>
                                ) : (
                                    <text key={`n-${b.code}`} fontSize={0.55} letterSpacing={0.12} textAnchor="middle"
                                        fill="var(--bark)" pointerEvents="none"
                                        transform={`translate(${b.x + b.w / 2} ${b.y + b.h / 2}) rotate(-90)`}>
                                        {b.side === 'ne' ? 'CORTINA NOR-ESTE' : 'CORTINA SUR-OESTE'}
                                    </text>
                                )
                            )}

                            {selectedBed && (
                                <rect x={selectedBed.x} y={selectedBed.y} width={selectedBed.w} height={selectedBed.h}
                                    fill="none" stroke="var(--select)" strokeWidth={3} vectorEffect="non-scaling-stroke"
                                    pointerEvents="none" />
                            )}

                            {/* Lotes en línea */}
                            {batches.filter((b) => b.id !== hiddenId).map((b) => {
                                const bed = bedByCode.get(b.bed_code)
                                if (!bed) return null
                                const r = rr(plantRadius(b.spacing_m))
                                const removed = removedSets.get(b.id) ?? new Set<number>()
                                const color = speciesColor.get(b.species_id) || 'var(--muted)'
                                const isSel = selected?.kind === 'batch' && selected.id === b.id
                                const editing = removeMode && isSel
                                // Más grandes mientras se selecciona o se quitan plantas (sin pisarse entre sí)
                                const pr = Math.min(r * (editing ? 1.5 : isSel ? 1.25 : 1), b.spacing_m * 0.48)

                                const bb = batchBounds(b)
                                const p1 = bedPointToTerrain(bed, bb.latMin, bb.alongMin)
                                const p2 = bedPointToTerrain(bed, bb.latMax, bb.alongMax)
                                const pad = 0.2
                                const rx = Math.min(p1.x, p2.x) - pad
                                const ry = Math.min(p1.y, p2.y) - pad
                                const rw = Math.abs(p1.x - p2.x) + pad * 2
                                const rh = Math.abs(p1.y - p2.y) + pad * 2

                                return (
                                    <g key={b.id} opacity={dimmed.has(b.id) ? 0.15 : 1}
                                        pointerEvents={dimmed.has(b.id) ? 'none' : undefined}>
                                        {!editing && (
                                            <rect x={rx} y={ry} width={rw} height={rh} fill="transparent" className="cursor-pointer"
                                                onClick={(e) => handle(e, () => onSelect({ kind: 'batch', id: b.id }))} />
                                        )}
                                        {isSel && (
                                            <rect x={rx} y={ry} width={rw} height={rh} fill="none" stroke="var(--select)" strokeWidth={2}
                                                strokeDasharray="5 3" vectorEffect="non-scaling-stroke" pointerEvents="none" />
                                        )}
                                        {batchSlots(b).map((s) => {
                                            const pt = bedPointToTerrain(bed, s.lateral, s.along)
                                            const gone = removed.has(s.slot)
                                            if (gone && !editing) return null
                                            const hitR = Math.min(Math.max(r, view.k > 0 ? 6 / view.k : r), b.spacing_m / 2)
                                            return (
                                                <g key={s.slot}>
                                                    {gone ? (
                                                        <circle cx={pt.x} cy={pt.y} r={pr} fill="none" stroke="var(--muted)" strokeWidth={1}
                                                            strokeDasharray="2 2" vectorEffect="non-scaling-stroke" pointerEvents="none" />
                                                    ) : (
                                                        <circle cx={pt.x} cy={pt.y} r={pr} fill={color} stroke="var(--ivory)" strokeWidth={1}
                                                            vectorEffect="non-scaling-stroke" pointerEvents="none" />
                                                    )}
                                                    {editing && (
                                                        <circle cx={pt.x} cy={pt.y} r={hitR} fill="transparent" className="cursor-pointer"
                                                            onClick={(e) => handle(e, () => onToggleSlot(b.id, s.slot))} />
                                                    )}
                                                </g>
                                            )
                                        })}
                                    </g>
                                )
                            })}

                            {/* Plantas individuales fijas */}
                            {plants.filter((p) => p.id !== hiddenId).map((p) => {
                                const bed = bedByCode.get(p.bed_code)
                                if (!bed) return null
                                const pt = bedPointToTerrain(bed, p.lateral_m, p.along_m)
                                const r = rr(plantRadius())
                                const isSel = selected?.kind === 'plant' && selected.id === p.id
                                const rd = isSel ? Math.max(r * 1.6, 4 / view.k) : r   // más grande al seleccionarla
                                return (
                                    <g key={p.id} className={dimmed.has(p.id) ? '' : 'cursor-pointer'}
                                        opacity={dimmed.has(p.id) ? 0.15 : 1}
                                        pointerEvents={dimmed.has(p.id) ? 'none' : undefined}
                                        onClick={(e) => handle(e, () => onSelect({ kind: 'plant', id: p.id }))}>
                                        <circle cx={pt.x} cy={pt.y} r={Math.max(rd * 1.6, 5 / view.k)} fill="transparent" />
                                        <circle cx={pt.x} cy={pt.y} r={rd} fill={speciesColor.get(p.species_id) || 'var(--muted)'}
                                            stroke="var(--ivory)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
                                        {isSel && (
                                            <circle cx={pt.x} cy={pt.y} r={rd * 1.9} fill="none" stroke="var(--select)" strokeWidth={2.5}
                                                vectorEffect="non-scaling-stroke" pointerEvents="none" />
                                        )}
                                    </g>
                                )
                            })}

                            {/* Carteles de estaca: número de cada cantero, debajo del extremo de la puerta */}
                            {layout.beds.filter((b) => b.role === 'inner').map((b) => {
                                const w = Math.min(b.w * 0.8, 26 / view.k)   // nunca más ancho que el cantero
                                const h = w * 0.62
                                const cx = b.x + b.w / 2
                                const top = b.y + b.h + h * 0.35
                                return (
                                    <g key={`sign-${b.code}`} className="cursor-pointer"
                                        onClick={(e) => handle(e, () => setSelectedBedCode(b.code))}>
                                        {/* Zona táctil generosa debajo del cantero: tocar el cartel lo selecciona */}
                                        <rect x={cx - Math.max(w, 36 / view.k) / 2} y={b.y + b.h} width={Math.max(w, 36 / view.k)}
                                            height={Math.max(top + h + 6 / view.k - (b.y + b.h), 36 / view.k)} fill="transparent" />
                                        <line x1={cx} y1={b.y + b.h} x2={cx} y2={top} stroke="var(--stake-post)"
                                            strokeWidth={2} vectorEffect="non-scaling-stroke" pointerEvents="none" />
                                        <rect x={cx - w / 2} y={top} width={w} height={h} rx={h * 0.18}
                                            fill="var(--stake-wood)" stroke="var(--stake-edge)" strokeWidth={1.2}
                                            vectorEffect="non-scaling-stroke" pointerEvents="none" />
                                        <text x={cx} y={top + h * 0.73} fontSize={h * 0.72} fontWeight={700}
                                            textAnchor="middle" fill="var(--stake-ink)" pointerEvents="none">{b.label}</text>
                                    </g>
                                )
                            })}

                            {/* Pines de tareas (tamaño constante en pantalla) */}
                            {pins.filter((p) => p.taskId !== hiddenPinId).map((p) => {
                                const pt = pinToTerrain(layout, p.x_m, p.y_m)
                                const isSel = selected?.kind === 'pin' && selected.id === p.taskId
                                return (
                                    <g key={p.taskId} className="cursor-pointer"
                                        transform={`translate(${pt.x} ${pt.y}) scale(${(isSel ? 1.25 : 1) / view.k})`}
                                        onClick={(e) => handle(e, () => onSelect({ kind: 'pin', id: p.taskId }))}>
                                        <circle cy={-20} r={22} fill="transparent" />
                                        <PinShape color={p.color} star={p.star} selected={isSel} />
                                    </g>
                                )
                            })}

                            {/* Vista previa provisional (planta o lote) */}
                            {draftPoints.map((p, i) => (
                                <circle key={i} cx={p.x} cy={p.y} r={Math.max(draftR, 3 / view.k)} fill={draftColor} fillOpacity={0.85}
                                    stroke="var(--ink)" strokeWidth={1} vectorEffect="non-scaling-stroke" pointerEvents="none" />
                            ))}

                            {/* Marcador arrastrable de plantas y lotes: un anillo */}
                            {anchor && (
                                <g className="cursor-move"
                                    onPointerDown={(e) => {
                                        e.stopPropagation()
                                        markerDrag.current = true
                                        moved.current = false
                                        wrapRef.current?.setPointerCapture(e.pointerId)
                                    }}>
                                    <circle cx={anchor.x} cy={anchor.y} r={Math.max(0.5, 10 / view.k)} fill="transparent" />
                                    <circle cx={anchor.x} cy={anchor.y} r={Math.max(draftR, 3 / view.k) * 2} fill="none" stroke="var(--ink)"
                                        strokeWidth={1.5} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
                                </g>
                            )}

                            {/* Pin provisional de una tarea (arrastrable, en cualquier punto) */}
                            {pinAnchor && (
                                <g className="cursor-move"
                                    transform={`translate(${pinAnchor.x} ${pinAnchor.y}) scale(${1 / view.k})`}
                                    onPointerDown={(e) => {
                                        e.stopPropagation()
                                        markerDrag.current = true
                                        moved.current = false
                                        wrapRef.current?.setPointerCapture(e.pointerId)
                                    }}>
                                    <circle cy={-20} r={28} fill="transparent" />
                                    <PinShape color="var(--status-in-review)" dashed />
                                </g>
                            )}
                        </g>
                    </svg>
                )}

                <p className="pointer-events-none absolute left-3 top-2 rounded-md bg-ivory/80 px-1.5 text-xs font-medium text-bark">
                    Cerco {fmt(fence.w)} × {fmt(fence.h)} m · {numberedCount} canteros · 3 cortinas de viento
                    {` · ${plants.length} plantas · ${batches.length} lotes`}
                    {pins.length > 0 && ` · ${pins.length} pines`}
                </p>

                <Compass />

                {children}

                {/* Controles */}
                <div className="absolute right-2 top-[4.75rem] flex flex-col gap-1"
                    onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => zoomCenter(1.3)} className="h-11 w-11 rounded-xl border border-line bg-ivory text-xl font-semibold text-ink shadow-sm hover:border-forest">+</button>
                    <button onClick={() => zoomCenter(1 / 1.3)} className="h-11 w-11 rounded-xl border border-line bg-ivory text-xl font-semibold text-ink shadow-sm hover:border-forest">−</button>
                    <button onClick={fitAll} title="Ajustar a pantalla" className="h-11 w-11 rounded-xl border border-line bg-ivory text-base font-semibold text-ink shadow-sm hover:border-forest">⤢</button>
                </div>

                {/* Barra de escala de 5 m */}
                {view && (
                    <div className="pointer-events-none absolute bottom-3 right-3 text-xs">
                        <div className="border-b-2 border-l-2 border-r-2 border-stone-700" style={{ width: view.k * 5, height: 6 }} />
                        <div className="text-center">5 m</div>
                    </div>
                )}

                {/* Info del cantero seleccionado */}
                <div className="absolute bottom-3 left-3 max-w-xs rounded-xl border border-line bg-ivory/95 p-3 text-sm text-ink shadow-sm"
                    onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                    {selectedBed ? (
                        <>
                            <div className="font-medium">{bedTitle(selectedBed)}</div>
                            <div className="text-stone-600">
                                {fmt(selectedBed.w)} × {fmt(selectedBed.h)} m · {fmt(selectedBed.w * selectedBed.h)} m²
                            </div>
                            {BED_TYPE_BY_CODE[selectedBed.code] && (
                                <div className="mt-0.5 text-xs font-semibold text-bark">
                                    Tipo: {BED_TYPES[BED_TYPE_BY_CODE[selectedBed.code]].label}
                                </div>
                            )}
                        </>
                    ) : (
                        <span className="text-stone-600">Tocá un cantero para ver sus medidas.</span>
                    )}
                </div>
            </div>
        </div>
    )
}