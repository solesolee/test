import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line,
} from 'recharts'

// ─── Constants ───────────────────────────────────────────────────────────────

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

const PRIORITY_COLORS = {
  'SANGAT TINGGI': '#ef4444',
  'TINGGI':        '#f59e0b',
  'SEDANG':        '#10b981',
  'NORMAL':        '#3b82f6',
}

const PIE_COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6']

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getPriorityClass(score) {
  if (score >= 85) return 'SANGAT TINGGI'
  if (score >= 75) return 'TINGGI'
  if (score >= 51) return 'SEDANG'
  return 'NORMAL'
}

function daysLeft(deadline) {
  if (!deadline) return null
  const d = new Date(deadline)
  const now = new Date()
  const diff = d.setHours(0, 0, 0, 0) - now.setHours(0, 0, 0, 0)
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-lg text-sm">
      <p className="font-bold text-blue-950 mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="font-medium">
          {p.name}: <span className="font-bold">{p.value}</span>
        </p>
      ))}
    </div>
  )
}

// ─── Stat Summary Card ────────────────────────────────────────────────────────

function SummaryCard({ label, value, sub, color }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col gap-1">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`text-4xl font-black ${color}`}>{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function DashboardAnalitik() {
  const [rows, setRows]       = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')

  useEffect(() => {
    let alive = true
    const load = async () => {
      setLoading(true)
      setError('')

      const { data: authData } = await supabase.auth.getUser()
      const user = authData?.user
      if (!user) return

      const { data, error } = await supabase
        .from('view_priority_tasks')
        .select('*')
        .eq('user_id', user.id)

      if (!alive) return
      if (error) { setError(error.message); setRows([]) }
      else setRows(data || [])
      setLoading(false)
    }
    load()
    return () => { alive = false }
  }, [])

  // ── Derived data ────────────────────────────────────────────────────────────

  const summary = useMemo(() => {
    const total    = rows.length
    const selesai  = rows.filter(r => r.status === 'selesai').length
    const terlambat = rows.filter(r => {
      if (r.status === 'selesai') return false
      const left = daysLeft(r.deadline_at)
      return left !== null && left < 0
    }).length
    const urgent   = rows.filter(r => Number(r.total_priority_score || 0) >= 80).length
    const pct      = total > 0 ? Math.round((selesai / total) * 100) : 0
    return { total, selesai, terlambat, urgent, pct }
  }, [rows])

  // Bar chart: kegiatan per bulan (selesai vs menunggu)
  const barData = useMemo(() => {
    const map = {}
    rows.forEach(r => {
      const d = new Date(r.created_at)
      if (isNaN(d)) return
      const key = d.getMonth() // 0–11
      if (!map[key]) map[key] = { bulan: BULAN[key], Selesai: 0, Menunggu: 0 }
      if (r.status === 'selesai') map[key].Selesai++
      else map[key].Menunggu++
    })
    // Ambil 6 bulan terakhir dari data yang ada
    return Object.values(map).sort((a, b) => BULAN.indexOf(a.bulan) - BULAN.indexOf(b.bulan))
  }, [rows])

  // Pie chart: distribusi prioritas
  const pieData = useMemo(() => {
    const map = { 'SANGAT TINGGI': 0, 'TINGGI': 0, 'SEDANG': 0, 'NORMAL': 0 }
    rows.forEach(r => {
      const pc = getPriorityClass(Number(r.total_priority_score || 0))
      map[pc]++
    })
    return Object.entries(map)
      .filter(([, v]) => v > 0)
      .map(([name, value]) => ({ name, value }))
  }, [rows])

  // Line chart: tren kinerja per bulan (total kegiatan aktif vs selesai)
  const lineData = useMemo(() => {
    const map = {}
    rows.forEach(r => {
      const d = new Date(r.created_at)
      if (isNaN(d)) return
      const key = d.getMonth()
      if (!map[key]) map[key] = { bulan: BULAN[key], Selesai: 0, Menunggu: 0 }
      if (r.status === 'selesai') map[key].Selesai++
      else map[key].Menunggu++
    })
    return Object.values(map).sort((a, b) => BULAN.indexOf(a.bulan) - BULAN.indexOf(b.bulan))
  }, [rows])

  // ── Render ──────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <section className="px-6 py-8 lg:px-10">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-slate-400 text-center">
          Memuat data analitik...
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="px-6 py-8 lg:px-10">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">{error}</div>
      </section>
    )
  }

  return (
    <section className="px-6 py-8 lg:px-10">
      {/* Title */}
      <div className="mb-8">
        <h1 className="text-4xl font-black tracking-tight text-blue-950">Dashboard Analitik</h1>
        <p className="mt-2 text-slate-600">Analisis kinerja dan statistik kegiatan ASN</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <SummaryCard label="Total Kegiatan"   value={summary.total}     color="text-blue-950"   sub="Semua kegiatan" />
        <SummaryCard label="Selesai"          value={summary.selesai}   color="text-emerald-600" sub={`${summary.pct}% dari total`} />
        <SummaryCard label="Terlambat"        value={summary.terlambat} color="text-slate-500"   sub="Deadline terlewat" />
        <SummaryCard label="Sangat Prioritas" value={summary.urgent}    color="text-red-600"     sub="Score ≥ 80" />
      </div>

      {/* Row 1: Bar Chart + Pie Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">

        {/* Bar Chart */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-blue-950 mb-6">Kegiatan Per Bulan</h2>
          {barData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-slate-400 text-sm">Belum ada data</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={barData} barSize={20} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="bulan" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 13, paddingTop: 12 }} />
                <Bar dataKey="Selesai"  fill="#1e3a5f" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Menunggu" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Pie Chart */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-blue-950 mb-6">Distribusi Prioritas</h2>
          {pieData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-slate-400 text-sm">Belum ada data</div>
          ) : (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width="55%" height={260}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%" cy="50%"
                    innerRadius={60} outerRadius={110}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={entry.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              {/* Legend manual */}
              <div className="flex flex-col gap-3">
                {pieData.map((entry, i) => (
                  <div key={entry.name} className="flex items-center gap-2.5">
                    <div
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                    />
                    <div>
                      <p className="text-xs text-slate-500 leading-none">{entry.name}</p>
                      <p className="text-sm font-bold text-blue-950">{entry.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Line Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-bold text-blue-950 mb-6">Tren Kinerja</h2>
        {lineData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-slate-400 text-sm">Belum ada data</div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={lineData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="bulan" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 13, paddingTop: 12 }} />
              <Line
                type="monotone" dataKey="Selesai"
                stroke="#1e3a5f" strokeWidth={2.5}
                dot={{ r: 5, fill: '#1e3a5f', strokeWidth: 0 }}
                activeDot={{ r: 7 }}
              />
              <Line
                type="monotone" dataKey="Menunggu"
                stroke="#f59e0b" strokeWidth={2.5}
                dot={{ r: 5, fill: '#f59e0b', strokeWidth: 0 }}
                activeDot={{ r: 7 }}
                strokeDasharray="5 4"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  )
}
