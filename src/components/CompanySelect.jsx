import { useState, useRef, useEffect } from 'react'

export default function CompanySelect({ companies, value, onChange }) {
  const [search, setSearch]           = useState(value || '')
  const [open, setOpen]               = useState(false)
  const ref                           = useRef(null)

  useEffect(() => {
    function onClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  // Sync search box when value is cleared externally
  useEffect(() => { if (!value) setSearch('') }, [value])

  const filtered = search.trim()
    ? companies.filter(c => c.toLowerCase().includes(search.toLowerCase()))
    : companies

  function select(name) {
    onChange(name)
    setSearch(name)
    setOpen(false)
  }

  function clear() {
    onChange('')
    setSearch('')
  }

  return (
    <div ref={ref} style={s.wrap}>
      <div style={{ ...s.inputWrap, ...(open ? s.inputWrapOpen : {}) }}>
        <span style={s.icon}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
        </span>
        <input
          style={s.input}
          placeholder="Search company name..."
          value={search}
          onChange={e => { setSearch(e.target.value); onChange(''); setOpen(true) }}
          onFocus={() => setOpen(true)}
          autoComplete="off"
        />
        {value && (
          <button type="button" style={s.clearBtn} onClick={clear}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        )}
      </div>

      {value && (
        <div style={s.selectedPill}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M20 6 9 17l-5-5"/>
          </svg>
          {value}
        </div>
      )}

      {open && !value && (
        <div style={s.dropdown}>
          {filtered.length === 0 ? (
            <div style={s.noResult}>No companies found</div>
          ) : (
            <>
              {filtered.slice(0, 60).map(name => (
                <div
                  key={name}
                  style={s.option}
                  onMouseEnter={e => e.currentTarget.style.background = '#F0F7FF'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  onMouseDown={() => select(name)}
                >
                  {name}
                </div>
              ))}
              {filtered.length > 60 && (
                <div style={s.moreHint}>+{filtered.length - 60} more — keep typing</div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

const s = {
  wrap:         { position: 'relative' },
  inputWrap: {
    display: 'flex', alignItems: 'center', gap: 8,
    border: '1.5px solid #E2E8F0', borderRadius: 10,
    background: '#fff', padding: '0 12px',
    transition: 'border-color 0.15s',
  },
  inputWrapOpen: { borderColor: '#3B82F6', boxShadow: '0 0 0 3px rgba(59,130,246,0.1)' },
  icon:    { flexShrink: 0, display: 'flex', alignItems: 'center' },
  input: {
    flex: 1, border: 'none', outline: 'none',
    fontSize: 14, color: '#0F172A', background: 'transparent',
    padding: '11px 0',
  },
  clearBtn: {
    background: 'none', border: 'none', cursor: 'pointer',
    color: '#94A3B8', display: 'flex', alignItems: 'center', padding: 2,
    borderRadius: 4,
  },
  selectedPill: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    marginTop: 8, padding: '4px 12px',
    background: '#EFF6FF', color: '#2563EB',
    borderRadius: 20, fontSize: 13, fontWeight: 600,
  },
  dropdown: {
    position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 200,
    background: '#fff', border: '1.5px solid #E2E8F0', borderRadius: 10,
    boxShadow: '0 8px 30px rgba(0,0,0,0.1)',
    maxHeight: 336, overflowY: 'auto',
  },
  option: {
    padding: '7px 14px', fontSize: 14, cursor: 'pointer',
    color: '#0F172A', borderBottom: '1px solid #F8FAFC',
    transition: 'background 0.1s',
  },
  noResult: { padding: '14px', color: '#94A3B8', fontSize: 13, textAlign: 'center' },
  moreHint: { padding: '8px 14px', color: '#94A3B8', fontSize: 12, textAlign: 'center', background: '#F8FAFC' },
}
