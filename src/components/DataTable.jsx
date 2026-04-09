import { useState } from 'react'
import { formatDateInTz } from '../utils/dateUtils.js'

const PAGE_SIZE = 100

const LC_COLORS = {
  'active':              { bg: '#DCFCE7', color: '#166534' },
  'lifecycle completed': { bg: '#F1F5F9', color: '#475569' },
}

const COLUMNS = [
  { key: 'recordId',       label: 'Record ID',        align: 'left'  },
  { key: 'shipmentStatus', label: 'Shipment Status',   align: 'left'  },
  { key: 'shipmentCreated',label: 'Shipment Created',  align: 'left'  },
  { key: 'subscriptionId', label: 'Subscription ID',   align: 'left'  },
  { key: 'subscriptionKey',label: 'Subscription Key',  align: 'left'  },
  { key: 'container',      label: 'Container',         align: 'left'  },
  { key: 'status',         label: 'Status',            align: 'left'  },
  { key: 'lifeCycleStatus',label: 'Life Cycle Status', align: 'center'},
]

export default function DataTable({ rows, tzOffset }) {
  const [page, setPage] = useState(1)
  const total      = rows.length
  const totalPages = Math.ceil(total / PAGE_SIZE)
  const paged      = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  // Reset to page 1 when rows change
  // (handled by key prop in parent)

  function renderCell(row, col) {
    if (col.key === 'shipmentCreated') return formatDateInTz(row.shipmentCreated, tzOffset)
    if (col.key === 'lifeCycleStatus') {
      const lc = row.lifeCycleStatus || ''
      const c  = LC_COLORS[lc] || { bg: '#FEF3C7', color: '#92400E' }
      return (
        <span style={{ ...s.badge, background: c.bg, color: c.color }}>
          {lc || '—'}
        </span>
      )
    }
    if (col.key === 'container') return <code style={s.code}>{row.container || '—'}</code>
    return row[col.key] ?? '—'
  }

  return (
    <div style={s.wrap}>
      <div style={s.tableWrap}>
        <table style={s.table}>
          <thead>
            <tr>
              {COLUMNS.map(col => (
                <th key={col.key} style={{ ...s.th, textAlign: col.align }}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.map((row, i) => (
              <tr key={i} style={i % 2 === 0 ? s.rowEven : s.rowOdd}>
                {COLUMNS.map(col => (
                  <td key={col.key} style={{ ...s.td, textAlign: col.align }}>
                    {renderCell(row, col)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={s.pagination}>
          <span style={s.pageInfo}>
            Rows {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total.toLocaleString()}
          </span>

          <div style={s.pageControls}>
            <PgBtn onClick={() => setPage(1)} disabled={page === 1}>«</PgBtn>
            <PgBtn onClick={() => setPage(p => p - 1)} disabled={page === 1}>‹</PgBtn>

            {buildPageRange(page, totalPages).map((p, i) =>
              p === '…'
                ? <span key={`e${i}`} style={s.ellipsis}>…</span>
                : <PgBtn key={p} active={p === page} onClick={() => setPage(p)}>{p}</PgBtn>
            )}

            <PgBtn onClick={() => setPage(p => p + 1)} disabled={page === totalPages}>›</PgBtn>
            <PgBtn onClick={() => setPage(totalPages)} disabled={page === totalPages}>»</PgBtn>
          </div>
        </div>
      )}
    </div>
  )
}

function PgBtn({ children, onClick, disabled, active }) {
  return (
    <button
      type="button"
      style={{
        ...s.pgBtn,
        ...(active   ? s.pgBtnActive   : {}),
        ...(disabled ? s.pgBtnDisabled : {}),
      }}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  )
}

function buildPageRange(current, total) {
  const pages = Array.from({ length: total }, (_, i) => i + 1)
    .filter(p => p === 1 || p === total || Math.abs(p - current) <= 2)
  const result = []
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) result.push('…')
    result.push(p)
  })
  return result
}

const s = {
  wrap:     { display: 'flex', flexDirection: 'column', gap: 0 },
  tableWrap:{ overflowX: 'auto' },
  table:    { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: {
    padding: '12px 16px',
    background: '#F8FAFC',
    color: '#64748B',
    fontWeight: 600,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    borderBottom: '1px solid #E2E8F0',
    whiteSpace: 'nowrap',
  },
  td:      { padding: '12px 16px', color: '#334155', borderBottom: '1px solid #F1F5F9', whiteSpace: 'nowrap' },
  rowEven: { background: '#fff' },
  rowOdd:  { background: '#FAFBFC' },
  badge: {
    display: 'inline-block', padding: '3px 10px',
    borderRadius: 20, fontSize: 12, fontWeight: 600,
    whiteSpace: 'nowrap',
  },
  code: {
    fontFamily: 'monospace', fontSize: 12,
    background: '#F1F5F9', color: '#334155',
    padding: '2px 6px', borderRadius: 4,
  },
  pagination: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '14px 16px', borderTop: '1px solid #E2E8F0',
    flexWrap: 'wrap', gap: 10,
  },
  pageInfo:     { fontSize: 13, color: '#64748B' },
  pageControls: { display: 'flex', alignItems: 'center', gap: 4 },
  pgBtn: {
    minWidth: 32, height: 32, padding: '0 8px',
    border: '1px solid #E2E8F0', borderRadius: 6,
    background: '#fff', color: '#374151',
    fontSize: 13, fontWeight: 500, cursor: 'pointer',
  },
  pgBtnActive:   { background: '#2563EB', color: '#fff', border: '1px solid #2563EB' },
  pgBtnDisabled: { opacity: 0.35, cursor: 'default' },
  ellipsis:      { padding: '0 4px', color: '#94A3B8', fontSize: 13, lineHeight: '32px' },
}
