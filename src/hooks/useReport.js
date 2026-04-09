import { useState, useEffect } from 'react'

export function useCompanies() {
  const [companies, setCompanies] = useState([])

  useEffect(() => {
    fetch('/api/companies')
      .then(r => r.json())
      .then(data => Array.isArray(data) ? setCompanies(data) : [])
      .catch(() => {})
  }, [])

  return companies
}

export function useReport() {
  const [rows, setRows]       = useState(null)
  const [meta, setMeta]       = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  async function generate({ companyName, startDate, endDate, tzOffset }) {
    setError('')
    setRows(null)
    setMeta(null)
    setLoading(true)
    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName, startDate, endDate, tzOffset }),
      })
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || 'Failed') }
      const data = await res.json()
      setRows(data.rows)
      setMeta({ companyName: data.companyName, startDate, endDate, tzOffset })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function downloadExcel({ companyName, startDate, endDate, tzOffset }) {
    try {
      const res = await fetch('/api/report/excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName, startDate, endDate, tzOffset }),
      })
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || 'Failed') }
      const blob = await res.blob()
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href = url
      a.download = `tracking_${companyName.replace(/\s+/g, '_')}_${startDate}_${endDate}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err.message)
    }
  }

  return { rows, meta, loading, error, generate, downloadExcel }
}
