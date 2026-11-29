'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Plant, PlantCategory, TerrainConfig } from '@/types/map'
import {
    bedPointToTerrain, computeLayout, findBedAt, terrainPointToBed, type BedRect,
} from '@/lib/map/layout'

type View = { k: number; tx: number; ty: number } // k = píxeles por metro
export interface Draft { bedCode: string; lateral: number; along: number }

interface Props {
    config: TerrainConfig
    plants: Plant[]
    categories: PlantCategory[]
    selectedPlantId: string | null
    onSelectPlant: (id: string | null) => void
    placing: boolean              // formulario abierto: los clics ubican el marcador
    draft: Draft | null
    draftColor: string
    hiddenPlantId: string | null  // planta en edición (se dibuja como marcador provisional)
    onDraftMove: (d: Draft) => void
    children?: React.ReactNode
}

const fmt = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const round2 = (n: number) => Math.round(n * 100) / 100

function bedTitle(b: BedRect) {
    if (b.role === 'top') return 'Cantero del fondo (U invertida)'
    const n = Number(b.code.slice(1))
    return b.role === 'arm'
        ? `Cantero ${n} (brazo ${n === 1 ? 'izquierdo' : 'derecho'} de la U)`
        : `Cantero ${n}`
}

export function TerrainMap({
    config, plants, categories, selectedPlantId, onSelectPlant,
    placing, draft, draftColor, hiddenPlantId, onDraftMove, children,
}: Props) {
    const layout = useMemo(() => computeLayout(config), [config])
    const bedByCode = useMemo(() => new Map(layout.beds.map((b) => [b.code, b])), [layout])
    const catColor = useMemo(() => new Map(categories.map((c) => [c.id, c.color])), [categories])

    const wrapRef = useRef<HTMLDivElement>(null)
    const [view, setView] = useState<View | null>(null)
    const [selected, setSelected] = useState<string | null>(null)
    const drag = useRef<{ x: number; y: number } | null>(null)
    const moved = useRef(false)
    const markerDrag = useRef(false)

    const fit = useCallback(() => {
        const el = wrapRef.current
        if (!el) return
        const { width, height } = el.getBoundingClientRect()
        const pad = 3
        const k = Math.min(width / (layout.fence.w + pad * 2), height / (layout.fence.h + pad * 2))
        setView({ k, tx: (width - layout.fence.w * k) / 2, ty: (height - layout.fence.h * k) / 2 })
    }, [layout.fence.w, layout.fence.h])

    useEffect(() => {
        fit()
        const el = wrapRef.current
        if (!el) return
        const ro = new ResizeObserver(() => fit())
        ro.observe(el)
        return () => ro.disconnect()
    }, [fit])

    const zoomAt = useCallback((mx: number, my: number, factor: number) => {
        setView((v) => {
            if (!v) return v
            const k = clamp(v.k * factor, 2, 300)
            const r = k / v.k
            return { k, tx: mx - (mx - v.tx) * r, ty: my - (my - v.ty) * r }
        })
    }, [])

    // Zoom con rueda: listener "no pasivo" para frenar el scroll de la página
    useEffect(() => {
        const el = wrapRef.current
        if (!el) return
        const onWheel = (e: WheelEvent) => {
            // Sobre un panel, la rueda hace scroll normal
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

    // Pantalla → metros del terreno (inversa de translate + scale)
    const toTerrain = (clientX: number, clientY: number) => {
        const el = wrapRef.current
        if (!el || !view) return null
        const r = el.getBoundingClientRect()
        return { x: (clientX - r.left - view.tx) / view.k, y: (clientY - r.top - view.ty) / view.k }
    }

    const placeAt = (clientX: number, clientY: number) => {
        const p = toTerrain(clientX, clientY)
        if (!p) return
        const bed = findBedAt(layout.beds, p.x, p.y)
        if (!bed) return
        const { lateral, along } = terrainPointToBed(bed, p.x, p.y)
        onDraftMove({ bedCode: bed.code, lateral: round2(lateral), along: round2(along) })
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
        drag.current = { x: e.clientX, y: e.clientY }
        setView((v) => (v ? { ...v, tx: v.tx + dx, ty: v.ty + dy } : v))
    }
    const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        markerDrag.current = false
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
        drag.current = null
    }

    const selectBed = (code: string | null) => { if (!moved.current) setSelected(code) }
    const selectedBed = layout.beds.find((b) => b.code === selected)
    const { fence, door } = layout

    const draftBed = draft ? bedByCode.get(draft.bedCode) : undefined
    const draftPt = draft && draftBed ? bedPointToTerrain(draftBed, draft.lateral, draft.along) : null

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
                onClick={() => {
                    if (moved.current) return
                    setSelected(null)
                    onSelectPlant(null)
                }}
                className="relative min-h-[320px] flex-1 cursor-grab touch-none select-none overflow-hidden rounded-xl border bg-[#dbe8cf] text-stone-900 active:cursor-grabbing"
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
                                    fill="none" stroke="#a8915c" strokeWidth={2} vectorEffect="non-scaling-stroke"
                                    pointerEvents="none" />
                            ))}
                            {layout.beds.map((b) => (
                                <rect key={`f-${b.code}`} x={b.x} y={b.y} width={b.w} height={b.h}
                                    fill={config.bed_color} className={placing ? 'cursor-crosshair' : 'cursor-pointer'}
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        if (moved.current) return
                                        if (placing) placeAt(e.clientX, e.clientY)
                                        else selectBed(b.code)
                                    }} />
                            ))}

                            {/* Números de cantero (cerca de la puerta, donde along = 0) */}
                            {layout.beds.map((b) =>
                                b.role === 'top' ? (
                                    <text key={`t-${b.code}`} x={b.x + b.w / 2} y={b.y + b.h / 2 + 0.2} fontSize={0.55}
                                        textAnchor="middle" fill="#5b4a22" pointerEvents="none">{b.label}</text>
                                ) : (
                                    <text key={`t-${b.code}`} x={b.x + b.w / 2} y={b.y + b.h - 0.4} fontSize={0.65}
                                        textAnchor="middle" fill="#5b4a22" pointerEvents="none">{b.label}</text>
                                )
                            )}

                            {selectedBed && (
                                <rect x={selectedBed.x} y={selectedBed.y} width={selectedBed.w} height={selectedBed.h}
                                    fill="none" stroke="#2563eb" strokeWidth={3} vectorEffect="non-scaling-stroke"
                                    pointerEvents="none" />
                            )}

                            {/* Plantas individuales fijas */}
                            {plants.filter((p) => p.id !== hiddenPlantId).map((p) => {
                                const bed = bedByCode.get(p.bed_code)
                                if (!bed) return null
                                const pt = bedPointToTerrain(bed, p.lateral_m, p.along_m)
                                const isSel = p.id === selectedPlantId
                                return (
                                    <g key={p.id} className="cursor-pointer"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            if (moved.current) return
                                            if (placing) placeAt(e.clientX, e.clientY)
                                            else onSelectPlant(p.id)
                                        }}>
                                        <circle cx={pt.x} cy={pt.y} r={0.3} fill={(p.category_id && catColor.get(p.category_id)) || '#6b7280'}
                                            stroke="#ffffff" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                                        {isSel && (
                                            <circle cx={pt.x} cy={pt.y} r={0.55} fill="none" stroke="#2563eb" strokeWidth={3}
                                                vectorEffect="non-scaling-stroke" pointerEvents="none" />
                                        )}
                                    </g>
                                )
                            })}

                            {/* Marcador provisional (arrastrable) */}
                            {draftPt && (
                                <g className="cursor-move"
                                    onPointerDown={(e) => {
                                        e.stopPropagation()
                                        markerDrag.current = true
                                        moved.current = false
                                        wrapRef.current?.setPointerCapture(e.pointerId)
                                    }}>
                                    <circle cx={draftPt.x} cy={draftPt.y} r={0.9} fill="transparent" />
                                    <circle cx={draftPt.x} cy={draftPt.y} r={0.3} fill={draftColor} fillOpacity={0.85}
                                        stroke="#111827" strokeWidth={2} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
                                </g>
                            )}
                        </g>
                    </svg>
                )}

                <p className="pointer-events-none absolute left-3 top-2 text-xs text-stone-600">
                    Cerco {fmt(fence.w)} × {fmt(fence.h)} m · {layout.beds.length} canteros · {plants.length} plantas
                </p>

                {children}

                {/* Controles */}
                <div className="absolute right-3 top-3 flex flex-col gap-1"
                    onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => zoomCenter(1.3)} className="h-8 w-8 rounded border bg-white text-lg shadow">+</button>
                    <button onClick={() => zoomCenter(1 / 1.3)} className="h-8 w-8 rounded border bg-white text-lg shadow">−</button>
                    <button onClick={fit} title="Ajustar a pantalla" className="h-8 w-8 rounded border bg-white text-sm shadow">⤢</button>
                </div>

                {/* Barra de escala de 5 m */}
                {view && (
                    <div className="pointer-events-none absolute bottom-3 right-3 text-xs">
                        <div className="border-b-2 border-l-2 border-r-2 border-stone-700" style={{ width: view.k * 5, height: 6 }} />
                        <div className="text-center">5 m</div>
                    </div>
                )}

                {/* Info del cantero seleccionado */}
                <div className="absolute bottom-3 left-3 max-w-xs rounded-lg border bg-white/95 p-3 text-sm shadow"
                    onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                    {selectedBed ? (
                        <>
                            <div className="font-medium">{bedTitle(selectedBed)}</div>
                            <div className="text-stone-600">
                                {fmt(selectedBed.w)} × {fmt(selectedBed.h)} m · {fmt(selectedBed.w * selectedBed.h)} m²
                            </div>
                        </>
                    ) : (
                        <span className="text-stone-600">Tocá un cantero para ver sus medidas.</span>
                    )}
                </div>
            </div>
        </div>
    )
}