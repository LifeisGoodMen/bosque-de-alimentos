export const toNum = (s: string) => (s.trim() === '' ? NaN : Number(s.trim().replace(',', '.')))
export const fmtNum = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',')
export const fmtDate = (iso: string) => {
    const [y, m, d] = iso.split('-')
    return `${d}/${m}/${y}`
}