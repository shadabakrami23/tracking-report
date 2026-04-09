import { useState } from 'react'
import CompanySelect  from './components/CompanySelect.jsx'
import TimezonePicker from './components/TimezonePicker.jsx'
import DataTable      from './components/DataTable.jsx'
import { useCompanies, useReport } from './hooks/useReport.js'
import { formatOffset } from './utils/dateUtils.js'

export default function App() {
  const companies = useCompanies()
  const { rows, meta, loading, error, generate, downloadExcel } = useReport()

  const [company,   setCompany]   = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate,   setEndDate]   = useState('')
  const [tzOffset,  setTzOffset]  = useState(5.5)
  const [xlLoading, setXlLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!company) return
    await generate({ companyName: company, startDate, endDate, tzOffset })
  }

  async function handleExcel() {
    setXlLoading(true)
    await downloadExcel({ companyName: company, startDate, endDate, tzOffset })
    setXlLoading(false)
  }

  return (
    <div style={s.shell}>
      {/* ── Header ── */}
      <header style={s.header}>
        <div style={s.headerInner}>
          <div style={s.brand}>
            <span style={s.brandIcon}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
            </span>
            <div>
              <div style={s.brandName}>Shipwaves</div>
              <div style={s.brandSub}>Tracking Report Generator</div>
            </div>
          </div>
        </div>
      </header>

      <main style={s.main}>
        {/* ── Filter Card ── */}
        <section style={s.filterCard}>
          <div style={s.filterCardHeader}>
            <h2 style={s.filterTitle}>Generate Report</h2>
            <p style={s.filterDesc}>Select a company and date range to export container tracking data</p>
          </div>

          <form onSubmit={handleSubmit} style={s.form}>
            <div style={s.formRow}>
              {/* Company */}
              <div style={{ ...s.formGroup, flex: 2, minWidth: 200 }}>
                <label style={s.label}>Company</label>
                <CompanySelect
                  companies={companies}
                  value={company}
                  onChange={setCompany}
                />
              </div>

              {/* Start Date */}
              <div style={{ ...s.formGroup, minWidth: 140 }}>
                <label style={s.label}>Start Date</label>
                <input
                  style={s.dateInput}
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  required
                />
              </div>

              {/* End Date */}
              <div style={{ ...s.formGroup, minWidth: 140 }}>
                <label style={s.label}>End Date</label>
                <input
                  style={s.dateInput}
                  type="date"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  required
                />
              </div>

              {/* Timezone */}
              <div style={{ ...s.formGroup, minWidth: 220 }}>
                <label style={s.label}>
                  Timezone
                  <span style={s.tzBadge}>{formatOffset(tzOffset)}</span>
                </label>
                <TimezonePicker value={tzOffset} onChange={setTzOffset} />
              </div>
            </div>

            {/* Actions */}
            <div style={s.actions}>
              <button
                style={{ ...s.btnPrimary, ...(loading ? s.btnDisabled : {}) }}
                type="submit"
                disabled={loading || !company}
              >
                {loading ? (
                  <>
                    <span style={s.spinner} /> Generating…
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                    </svg>
                    Generate Report
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* ── Error ── */}
        {error && (
          <div style={s.errorBox}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            {error}
          </div>
        )}

        {/* ── Results Card ── */}
        {rows && (
          <section style={s.resultCard}>
            {/* Results toolbar */}
            <div style={s.resultToolbar}>
              <div style={s.resultMeta}>
                <span style={s.recordCount}>{rows.length.toLocaleString()} records</span>
                <span style={s.metaDivider} />
                <span style={s.metaCompany}>{meta.companyName}</span>
                <span style={s.metaDivider} />
                <span style={s.metaDate}>{meta.startDate} → {meta.endDate}</span>
                <span style={s.tzSmall}>{formatOffset(tzOffset)}</span>
              </div>

              <button
                style={{ ...s.btnExcel, ...(xlLoading ? s.btnDisabled : {}) }}
                type="button"
                onClick={handleExcel}
                disabled={xlLoading || rows.length === 0}
              >
                {xlLoading ? (
                  <><span style={s.spinner} /> Generating…</>
                ) : (
                  <>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="7 10 12 15 17 10"/>
                      <line x1="12" y1="15" x2="12" y2="3"/>
                    </svg>
                    Download Excel
                  </>
                )}
              </button>
            </div>

            {rows.length === 0 ? (
              <div style={s.empty}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth="1.5">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
                <p style={s.emptyText}>No records found for the selected criteria</p>
                <p style={s.emptyHint}>Try expanding your date range or selecting a different company</p>
              </div>
            ) : (
              <DataTable key={`${meta.companyName}-${meta.startDate}-${meta.endDate}`} rows={rows} tzOffset={tzOffset} />
            )}
          </section>
        )}
      </main>
    </div>
  )
}

const s = {
  shell: { minHeight: '100vh', background: '#F1F5F9', fontFamily: "'Segoe UI', system-ui, sans-serif" },

  // Header
  header:      { background: '#0F172A', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' },
  headerInner: { maxWidth: 1200, margin: '0 auto', padding: '0 32px', height: 60, display: 'flex', alignItems: 'center' },
  brand:       { display: 'flex', alignItems: 'center', gap: 12 },
  brandIcon: {
    width: 36, height: 36, background: '#2563EB',
    borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  brandName:   { color: '#fff', fontWeight: 700, fontSize: 15, lineHeight: 1.2 },
  brandSub:    { color: '#64748B', fontSize: 12 },

  // Main
  main: { maxWidth: 1200, margin: '0 auto', padding: '32px 32px', display: 'flex', flexDirection: 'column', gap: 20 },

  // Filter card
  filterCard: {
    background: '#fff', borderRadius: 14,
    border: '1px solid #E2E8F0',
    boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
  },
  filterCardHeader: {
    padding: '20px 24px 0',
  },
  filterTitle: { margin: 0, fontSize: 16, fontWeight: 700, color: '#0F172A' },
  filterDesc:  { margin: '4px 0 0', fontSize: 13, color: '#94A3B8' },
  form:        { padding: '20px 24px 24px', display: 'flex', flexDirection: 'column', gap: 16 },
  formGroup:   { display: 'flex', flexDirection: 'column', gap: 6, flex: 1 },
  formRow:     { display: 'flex', gap: 16, flexWrap: 'wrap' },
  label: {
    fontSize: 12, fontWeight: 600, color: '#64748B',
    textTransform: 'uppercase', letterSpacing: '0.05em',
    display: 'flex', alignItems: 'center', gap: 8,
  },
  dateInput: {
    padding: '11px 12px', border: '1.5px solid #E2E8F0',
    borderRadius: 10, fontSize: 14, color: '#0F172A',
    background: '#fff', outline: 'none',
  },
  tzBadge: {
    background: '#FEF3C7', color: '#92400E',
    borderRadius: 20, padding: '2px 8px', fontSize: 11, fontWeight: 700,
    textTransform: 'none', letterSpacing: 0,
  },
  actions: { display: 'flex', gap: 10, paddingTop: 4 },

  // Buttons
  btnPrimary: {
    display: 'inline-flex', alignItems: 'center', gap: 8,
    padding: '10px 22px', background: '#2563EB', color: '#fff',
    border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600,
    cursor: 'pointer', boxShadow: '0 1px 3px rgba(37,99,235,0.4)',
  },
  btnExcel: {
    display: 'inline-flex', alignItems: 'center', gap: 7,
    padding: '8px 18px', background: '#16A34A', color: '#fff',
    border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600,
    cursor: 'pointer',
  },
  btnDisabled: { opacity: 0.6, cursor: 'not-allowed' },

  // Spinner
  spinner: {
    display: 'inline-block', width: 14, height: 14,
    border: '2px solid rgba(255,255,255,0.3)',
    borderTopColor: '#fff', borderRadius: '50%',
    animation: 'spin 0.7s linear infinite',
  },

  // Error
  errorBox: {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '12px 16px', background: '#FEF2F2',
    border: '1px solid #FECACA', borderRadius: 10,
    color: '#DC2626', fontSize: 14,
  },

  // Result card
  resultCard: {
    background: '#fff', borderRadius: 14,
    border: '1px solid #E2E8F0',
    boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
  },
  resultToolbar: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '16px 20px', borderBottom: '1px solid #E2E8F0',
    flexWrap: 'wrap', gap: 10,
  },
  resultMeta:  { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  recordCount: { background: '#EFF6FF', color: '#1D4ED8', borderRadius: 20, padding: '3px 10px', fontSize: 13, fontWeight: 700 },
  metaDivider: { width: 1, height: 16, background: '#E2E8F0' },
  metaCompany: { fontSize: 14, fontWeight: 700, color: '#0F172A' },
  metaDate:    { fontSize: 13, color: '#64748B' },
  tzSmall:     { background: '#FEF3C7', color: '#92400E', borderRadius: 20, padding: '2px 8px', fontSize: 12, fontWeight: 600 },

  // Empty state
  empty: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    padding: '60px 20px', gap: 8,
  },
  emptyText: { margin: 0, fontSize: 15, fontWeight: 600, color: '#334155' },
  emptyHint: { margin: 0, fontSize: 13, color: '#94A3B8' },
}
