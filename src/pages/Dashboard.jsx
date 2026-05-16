import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useNavigate } from 'react-router-dom'
import StatCard from '../components/StatCard'
import PriorityTaskCard from '../components/PriorityTaskCard'

function daysLeft(deadline) {
  if (!deadline) return null
  const d = new Date(deadline)
  const now = new Date()
  const diff = d.setHours(0, 0, 0, 0) - now.setHours(0, 0, 0, 0)
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

function getValue(row, keys, fallback = '-') {
  for (const key of keys) {
    const value = row?.[key]
    if (value !== undefined && value !== null && value !== '') return value
  }
  return fallback
}

export default function Dashboard() {
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [rows, setRows]       = useState([])
  const [error, setError]     = useState('')

  useEffect(() => {
    let alive = true

    const load = async () => {
      setLoading(true)
      setError('')

      const { data: authData } = await supabase.auth.getUser()
      const user = authData?.user
      if (!user) { navigate('/login'); return }

      const { data, error } = await supabase
        .from('view_priority_tasks')
        .select('*')
        .eq('user_id', user.id)
        .order('total_priority_score', { ascending: false, nullsFirst: false })

      if (!alive) return

      if (error) {
        setError(error.message || 'Gagal mengambil data dashboard')
        setRows([])
      } else {
        setRows(data || [])
      }

      setLoading(false)
    }

    load()
    return () => { alive = false }
  }, [])

  const stats = useMemo(() => {
    const total = rows.length

    const urgent = rows.filter((row) =>
      Number(row.total_priority_score || 0) >= 80
    ).length

    const dueSoon = rows.filter((row) => {
      const left = daysLeft(getValue(row, ['deadline_at', 'deadline']))
      return left !== null && left >= 0 && left <= 3
    }).length

    return { total, urgent, dueSoon }
  }, [rows])

  return (
    <section className="px-6 py-8 lg:px-10">
      <div className="mb-8">
        <h1 className="text-4xl font-black tracking-tight text-blue-950">Dashboard</h1>
        <p className="mt-2 text-slate-600">
          Ringkasan prioritas kegiatan berdasarkan view_priority_tasks.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <StatCard title="Total Kegiatan"      value={stats.total}   accent="text-blue-950" />
        <StatCard title="Menunggu (≤3 hari)"  value={stats.dueSoon} accent="text-amber-600" />
        <StatCard title="Sangat Prioritas"    value={stats.urgent}  accent="text-red-600" />
      </div>

      <div className="mt-10 flex items-center justify-between">
        <h3 className="text-2xl font-bold text-blue-950">Kegiatan Prioritas</h3>
        <button
          onClick={() => navigate('/dashboard/semua')}
          className="text-sm font-semibold text-blue-950 hover:underline"
          type="button"
        >
          Lihat Semua →
        </button>
      </div>

      <div className="mt-5 space-y-4">
        {loading && (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-slate-500 shadow-sm">
            Memuat data prioritas...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && rows.length === 0 && (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-slate-500 shadow-sm">
            Belum ada data pada view_priority_tasks.
          </div>
        )}

        {!loading && !error && rows.map((row) => (
          <PriorityTaskCard key={row.id} row={row} />
        ))}
      </div>
    </section>
  )
}
