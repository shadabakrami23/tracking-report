import { useState, useRef, useEffect } from 'react'
import { ZONES } from '../utils/timezones.js'
import { formatOffset } from '../utils/dateUtils.js'

export default function TimezonePicker({ value, onChange }) {
  const [open, setOpen]         = useState(false)
  const [custom, setCustom]     = useState(value)
  const [isCustom, setIsCustom] = useState(false)
  const ref                     = useRef(null)

  // selected zone for display
  const selected = ZONES.find(z => z && z.offset === value && !isCustom) || null

  useEffect(() => {
    function onOut(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onOut)
    return () => document.removeEventListener('mousedown', onOut)
  }, [])

  function pick(zone) {
    if (zone.offset === null) {
      setIsCustom(true)
      setOpen(false)
      onChange(custom)
    } else {
      setIsCustom(false)
      setCustom(zone.offset)
      onChange(zone.offset)
      setOpen(false)
    }
  }

  function step(delta) {
    const next    = Math.round((custom + delta) * 2) / 2
    const clamped = Math.max(-12, Math.min(14, next))
    setCustom(clamped)
    onChange(clamped)
  }

  const triggerLabel = isCustom
    ? `⚙️  Custom · ${formatOffset(custom)}`
    : selected
      ? `${selected.flag}  ${selected.short} · ${formatOffset(selected.offset)}`
      : formatOffset(value)

  return (
    <div ref={ref} style={s.wrap}>
      {/* Trigger */}
      <button type="button" style={{ ...s.trigger, ...(open ? s.triggerOpen : {}) }} onClick={() => setOpen(o => !o)}>
        <span style={s.triggerLabel}>{triggerLabel}</span>
        <svg style={{ ...s.chevron, ...(open ? s.chevronUp : {}) }}
          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2.5">
          <path d="m6 9 6 6 6-6"/>
        </svg>
      </button>

      {/* Dropdown */}
      {open && (
        <div style={s.dropdown}>
          {ZONES.map((z, i) =>
            z === null
              ? <div key={`d${i}`} style={s.divider} />
              : (
                <div
                  key={`${z.short}-${z.offset}`}
                  style={{
                    ...s.item,
                    ...((z.offset === value && !isCustom) || (z.offset === null && isCustom) ? s.itemActive : {}),
                  }}
                  onMouseEnter={e => { if (!((z.offset === value && !isCustom) || (z.offset === null && isCustom))) e.currentTarget.style.background = '#F8FAFC' }}
                  onMouseLeave={e => { if (!((z.offset === value && !isCustom) || (z.offset === null && isCustom))) e.currentTarget.style.background = 'transparent' }}
                  onMouseDown={() => pick(z)}
                >
                  <span style={s.flag}>{z.flag}</span>
                  <span style={s.itemLabel}>{z.label}</span>
                  <span style={s.itemOffset}>
                    {z.offset === null ? '±custom' : formatOffset(z.offset)}
                  </span>
                </div>
              )
          )}
        </div>
      )}

      {/* Custom stepper */}
      {isCustom && (
        <div style={s.stepper}>
          <button type="button" style={s.stepBtn} onClick={() => step(-0.5)}>−</button>
          <span style={s.stepDisplay}>{formatOffset(custom)}</span>
          <button type="button" style={s.stepBtn} onClick={() => step(0.5)}>+</button>
        </div>
      )}
    </div>
  )
}

const s = {
  wrap: { position: 'relative', display: 'flex', flexDirection: 'column', gap: 8 },

  trigger: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '10px 12px', border: '1.5px solid #E2E8F0',
    borderRadius: 10, background: '#fff', cursor: 'pointer',
    fontSize: 14, color: '#0F172A', textAlign: 'left', width: '100%',
  },
  triggerOpen: { borderColor: '#3B82F6', boxShadow: '0 0 0 3px rgba(59,130,246,0.1)' },
  triggerLabel: { flex: 1 },
  chevron:   { flexShrink: 0, transition: 'transform 0.15s' },
  chevronUp: { transform: 'rotate(180deg)' },

  dropdown: {
    position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 300,
    background: '#fff', border: '1.5px solid #E2E8F0', borderRadius: 10,
    boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
    maxHeight: 336, overflowY: 'auto',
    padding: '4px 0',
  },

  divider: { height: 1, background: '#F1F5F9', margin: '4px 0' },

  item: {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '6px 12px', cursor: 'pointer',
    background: 'transparent', transition: 'background 0.1s',
  },
  itemActive: { background: '#EFF6FF' },
  flag:       { fontSize: 16, lineHeight: 1, flexShrink: 0 },
  itemLabel:  { flex: 1, fontSize: 13, color: '#0F172A' },
  itemOffset: { fontSize: 12, color: '#64748B', fontWeight: 600, flexShrink: 0 },

  stepper: { display: 'flex', alignItems: 'center', gap: 8 },
  stepBtn: {
    width: 34, height: 34, border: '1.5px solid #E2E8F0',
    borderRadius: 8, background: '#F8FAFC', fontSize: 18,
    fontWeight: 700, cursor: 'pointer', color: '#374151',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  stepDisplay: {
    flex: 1, textAlign: 'center', fontSize: 14, fontWeight: 700,
    color: '#2563EB', background: '#EFF6FF',
    borderRadius: 8, padding: '6px 10px',
    border: '1.5px solid #BFDBFE',
  },
}
