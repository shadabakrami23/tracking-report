import express from 'express'
import cors from 'cors'
import { MongoClient, ObjectId } from 'mongodb'
import ExcelJS from 'exceljs'
import { createRequire } from 'module'

const require = createRequire(import.meta.url)
const dotenv = require('dotenv')
dotenv.config()

const app = express()
app.use(cors())
app.use(express.json())

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017'
const DB_NAME   = process.env.DB_NAME   || 'shipwaves-api'

let db

async function getDb() {
  if (!db) {
    const client = new MongoClient(MONGO_URI)
    await client.connect()
    db = client.db(DB_NAME)
    console.log(`Connected to MongoDB: ${DB_NAME}`)
  }
  return db
}

// Convert a UTC date string to a human-readable string in the given UTC offset
function fmtInTz(dateStr, offsetHours) {
  if (!dateStr) return ''
  const utcMs   = new Date(dateStr).getTime()
  const localMs = utcMs + offsetHours * 3600000
  const d       = new Date(localMs)
  const p       = n => String(n).padStart(2, '0')
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ` +
         `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`
}

// Return { year, month (0-based) } for a UTC date shifted into offsetHours
function localYearMonth(dateStr, offsetHours) {
  const localMs = new Date(dateStr).getTime() + offsetHours * 3600000
  const d       = new Date(localMs)
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() }
}

// Shared helper — runs the exact aggregation pipeline
async function fetchRows(database, companyName, startDate, endDate, tzOffset = 5.5) {
  const company = await database.collection('companies').findOne({
    $or: [
      { name:    { $regex: companyName, $options: 'i' } },
      { company: { $regex: companyName, $options: 'i' } },
    ],
  })
  if (!company) return { error: `No company found matching "${companyName}"` }

  // Convert user-selected dates from their timezone to UTC
  // e.g. tzOffset=5.5 (IST): 2026-02-01 00:00 IST → 2026-01-31T18:30:00Z
  const offsetMs = tzOffset * 60 * 60 * 1000

  const start = new Date(new Date(startDate).getTime() - offsetMs)

  const endDay = new Date(endDate)
  endDay.setDate(endDay.getDate() + 1)
  const end = new Date(endDay.getTime() - offsetMs)

  const companyObjId = new ObjectId(company._id.toString())

  // Single pipeline that handles both old docs (top-level `created`) and
  // new docs (`shipmentCopy.created`) using $ifNull — so no data is missed
  const pipeline = [
    {
      $match: {
        shipperCompany: companyObjId,
        // Match against whichever date field exists on each document
        $or: [
          { 'shipmentCopy.created': { $gte: start, $lt: end } },
          {
            'shipmentCopy.created': { $exists: false },
            created: { $gte: start, $lt: end },
          },
        ],
        'containers.0': { $exists: true },
      },
    },
    {
      $unwind: { path: '$containers' },
    },
    {
      $group: {
        _id: {
          recordId:               { $ifNull: ['$shipmentCopy.recordId', '$recordId'] },
          shipmentStatus:         { $ifNull: ['$shipmentCopy.status',   '$status']   },
          // Use shipmentCopy.created if available, otherwise fall back to top-level created
          created:                { $ifNull: ['$shipmentCopy.created',  '$created']  },
          container:              '$containers.shipment.container_number',
          subscriptionId:         '$subscriptionId',
          subscriptionKey:        '$subscriptionKey',
          status:                 '$containers.shipment.status_verbose',
          lifecycleStatusVerbose: '$containers.shipment.lifecycle_status_verbose',
        },
      },
    },
    {
      $project: {
        _id:             0,
        recordId:        '$_id.recordId',
        shipmentStatus:  '$_id.shipmentStatus',
        shipmentCreated: '$_id.created',
        subscriptionId:  '$_id.subscriptionId',
        subscriptionKey: '$_id.subscriptionKey',
        container:       '$_id.container',
        status:          '$_id.status',
        lifeCycleStatus: '$_id.lifecycleStatusVerbose',
      },
    },
    {
      $sort: { shipmentCreated: 1 },
    },
  ]

  const rows = await database.collection('trackinginsights').aggregate(pipeline).toArray()
  return { rows, companyName: company.name || company.company, companyId: company._id }
}

// JSON report (used by browser table + CSV download)
app.post('/api/report', async (req, res) => {
  const { companyName, startDate, endDate, tzOffset } = req.body
  if (!companyName || !startDate || !endDate)
    return res.status(400).json({ error: 'companyName, startDate and endDate are required' })

  try {
    const database = await getDb()
    const result = await fetchRows(database, companyName, startDate, endDate, tzOffset ?? 5.5)
    if (result.error) return res.status(404).json({ error: result.error })
    console.log(`Found ${result.rows.length} rows for ${result.companyName}`)
    return res.json(result)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: err.message })
  }
})

// Excel report — one sheet per month
app.post('/api/report/excel', async (req, res) => {
  const { companyName, startDate, endDate, tzOffset } = req.body
  if (!companyName || !startDate || !endDate)
    return res.status(400).json({ error: 'companyName, startDate and endDate are required' })

  try {
    const database = await getDb()
    const result = await fetchRows(database, companyName, startDate, endDate, tzOffset ?? 5.5)
    if (result.error) return res.status(404).json({ error: result.error })

    const { rows } = result

    // Group rows by month in the SELECTED TIMEZONE (not UTC)
    const MONTH_NAMES = ['January','February','March','April','May','June',
                         'July','August','September','October','November','December']
    const monthMap = new Map()
    for (const row of rows) {
      const { year, month } = localYearMonth(row.shipmentCreated, tzOffset)
      const key   = `${year}-${String(month + 1).padStart(2, '0')}`
      const label = `${MONTH_NAMES[month]} ${year}`
      if (!monthMap.has(key)) monthMap.set(key, { label, rows: [] })
      monthMap.get(key).rows.push(row)
    }

    // If no date info, put everything in one sheet
    if (monthMap.size === 0) monthMap.set('All', { label: 'All Data', rows })

    const workbook = new ExcelJS.Workbook()
    workbook.creator = 'Shipwaves Tracking Report'
    workbook.created = new Date()

    const HEADERS = [
      { header: 'Record ID',        key: 'recordId',        width: 12 },
      { header: 'Shipment Status',  key: 'shipmentStatus',  width: 16 },
      { header: 'Shipment Created', key: 'shipmentCreated', width: 26 },
      { header: 'Subscription ID',  key: 'subscriptionId',  width: 16 },
      { header: 'Subscription Key', key: 'subscriptionKey', width: 22 },
      { header: 'Container',        key: 'container',       width: 18 },
      { header: 'Status',           key: 'status',          width: 32 },
      { header: 'Life Cycle Status',key: 'lifeCycleStatus', width: 20 },
    ]

    for (const [, { label, rows: sheetRows }] of monthMap) {
      // Excel sheet names max 31 chars, no special chars
      const sheetName = label.replace(/[/\\?*[\]]/g, '').slice(0, 31)
      const sheet = workbook.addWorksheet(sheetName)
      sheet.columns = HEADERS

      // Style header row
      const headerRow = sheet.getRow(1)
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } }
      headerRow.alignment = { vertical: 'middle', horizontal: 'center' }
      headerRow.height = 20

      // Add data rows
      for (const row of sheetRows) {
        sheet.addRow({
          ...row,
          shipmentCreated: fmtInTz(row.shipmentCreated, tzOffset),
        })
      }

      // Alternate row colors
      for (let i = 2; i <= sheetRows.length + 1; i++) {
        const r = sheet.getRow(i)
        if (i % 2 === 0) {
          r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F7FF' } }
        }
      }

      sheet.autoFilter = { from: 'A1', to: 'H1' }
    }

    const safeName = result.companyName.replace(/[^a-zA-Z0-9]/g, '_')
    const sign     = tzOffset >= 0 ? '+' : '-'
    const absOff   = Math.abs(tzOffset)
    const tzLabel  = `UTC${sign}${String(Math.floor(absOff)).padStart(2,'0')}${absOff % 1 ? '30' : '00'}`
    const filename = `tracking_${safeName}_${startDate}_${endDate}_${tzLabel}.xlsx`

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)

    await workbook.xlsx.write(res)
    res.end()
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: err.message })
  }
})

// Companies list
app.get('/api/companies', async (req, res) => {
  try {
    const database = await getDb()
    const companyIds = await database.collection('trackinginsights').distinct('shipperCompany')
    const companies  = await database.collection('companies').find(
      { _id: { $in: companyIds } },
      { projection: { name: 1, company: 1 } }
    ).toArray()
    const names = companies.map(c => c.name || c.company).filter(Boolean).sort()
    return res.json(names)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: err.message })
  }
})

app.get('/api/health', (_, res) => res.json({ ok: true }))

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`))
