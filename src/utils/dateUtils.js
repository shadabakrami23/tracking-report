export function formatOffset(offset) {
  const sign = offset >= 0 ? '+' : '-'
  const abs  = Math.abs(offset)
  const h    = String(Math.floor(abs)).padStart(2, '0')
  const m    = String((abs % 1) * 60).padStart(2, '0')
  return `UTC ${sign}${h}:${m}`
}

export function formatDateInTz(dateStr, offsetHours) {
  if (!dateStr) return '—'
  const utcMs   = new Date(dateStr).getTime()
  const localMs = utcMs + offsetHours * 60 * 60 * 1000
  const d       = new Date(localMs)
  const yyyy = d.getUTCFullYear()
  const mo   = String(d.getUTCMonth() + 1).padStart(2, '0')
  const dd   = String(d.getUTCDate()).padStart(2, '0')
  const hh   = String(d.getUTCHours()).padStart(2, '0')
  const mm   = String(d.getUTCMinutes()).padStart(2, '0')
  const ss   = String(d.getUTCSeconds()).padStart(2, '0')
  return `${dd}/${mo}/${yyyy}  ${hh}:${mm}:${ss}`
}
