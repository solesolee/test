import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'

function daysLeft(deadline) {
  if (!deadline) return null
  const d = new Date(deadline)
  const now = new Date()
  const diff = d.setHours(0, 0, 0, 0) - now.setHours(0, 0, 0, 0)
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

function formatDate(value) {
  if (!value) return '-'
  return new Date(value).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

function getPriorityClass(score) {
  if (score >= 80) return 'SANGAT TINGGI'
  if (score >= 60) return 'TINGGI'
  if (score >= 40) return 'SEDANG'
  return 'NORMAL'
}

function getCategory(row) {
  if (row.status === 'selesai') return 'selesai'
  const left = daysLeft(row.deadline_at)
  if (left !== null && left < 0) return 'terlambat'
  return 'dalam_proses'
}

function PriorityBadge({ priorityClass, category }) {
  if (category === 'selesai')
    return <span className="px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide bg-blue-100 text-blue-600">Selesai</span>
  if (category === 'terlambat')
    return <span className="px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide bg-slate-200 text-slate-500">Terlambat</span>

  const styles = {
    'SANGAT TINGGI': 'bg-red-100 text-red-600',
    'TINGGI':        'bg-amber-100 text-amber-600',
    'SEDANG':        'bg-emerald-100 text-emerald-600',
    'NORMAL':        'bg-green-100 text-green-600',
  }
  return <span className={`px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide ${styles[priorityClass] || 'bg-slate-100 text-slate-500'}`}>{priorityClass}</span>
}

function DayBox({ left, category, priorityClass }) {
  if (category === 'selesai')
    return (
      <div className="w-20 h-20 rounded-2xl bg-blue-500 flex flex-col items-center justify-center text-white shrink-0">
        <span className="text-2xl font-black leading-none">✓</span>
        <span className="text-[10px] font-semibold mt-1 opacity-90">selesai</span>
      </div>
    )

  if (category === 'terlambat')
    return (
      <div className="w-20 h-20 rounded-2xl bg-slate-400 flex flex-col items-center justify-center text-white shrink-0">
        <span className="text-3xl font-black leading-none">{left === null ? '?' : Math.abs(left)}</span>
        <span className="text-[10px] font-semibold mt-1 opacity-90">terlambat</span>
      </div>
    )

  const boxColors = {
    'SANGAT TINGGI': 'bg-red-500',
    'TINGGI':        'bg-amber-400',
    'SEDANG':        'bg-emerald-500',
    'NORMAL':        'bg-green-500',
  }
  return (
    <div className={`w-20 h-20 rounded-2xl flex flex-col items-center justify-center text-white shrink-0 ${boxColors[priorityClass] || 'bg-slate-400'}`}>
      <span className="text-3xl font-black leading-none">{left === null ? '?' : left}</span>
      <span className="text-[10px] font-semibold mt-1 opacity-90">hari</span>
    </div>
  )
}

function KegiatanCard({ row }) {
  const category      = getCategory(row)
  const priorityScore = Number(row.total_priority_score || 0)
  const priorityClass = getPriorityClass(priorityScore)
  const left          = daysLeft(row.deadline_at)

  const cardStyle = { selesai: 'bg-blue-50 border-blue-200', terlambat: 'bg-slate-100 border-slate-300', dalam_proses: 'bg-white border-blue-100' }[category]
  const titleStyle = { selesai: 'text-blue-800', terlambat: 'text-slate-400 line-through', dalam_proses: 'text-blue-950' }[category]
  const metaStyle  = { selesai: 'text-blue-400', terlambat: 'text-slate-400', dalam_proses: 'text-slate-600' }[category]

  return (
    <article className={`border rounded-2xl px-6 py-5 shadow-sm hover:shadow-md transition ${cardStyle}`}>
      <div className="flex items-center justify-between gap-6">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className={`text-lg font-bold truncate ${titleStyle}`}>{row.judul}</h3>
            <PriorityBadge priorityClass={priorityClass} category={category} />
          </div>
          <div className={`flex flex-wrap items-center gap-6 mt-3 text-sm ${metaStyle}`}>
            <div className="flex items-center gap-1.5">
              <span>⏰</span>
              <span>{left === null ? '-' : left < 0 ? `Terlambat ${Math.abs(left)} hari` : `Sisa ${left} hari`}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span>📅</span>
              <span>Deadline: {formatDate(row.deadline_at)}</span>
            </div>
          </div>
        </div>
        <DayBox left={left} category={category} priorityClass={priorityClass} />
      </div>
    </article>
  )
}

function TabButton({ label, count, active, onClick, countColor = 'bg-slate-200 text-slate-600' }) {
  return (
    <button onClick={onClick} type="button"
      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition ${active ? 'bg-blue-950 text-white shadow' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
      {label}
      {count !== undefined && (
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : countColor}`}>{count}</span>
      )}
    </button>
  )
}

const TABS = ['semua', 'dalam_proses', 'terlambat', 'selesai']
const TAB_LABELS = { semua: 'Semua', dalam_proses: 'Dalam Proses', terlambat: 'Terlambat', selesai: 'Selesai' }
const TAB_COUNT_COLORS = { semua: 'bg-blue-100 text-blue-700', dalam_proses: 'bg-blue-100 text-blue-700', terlambat: 'bg-red-100 text-red-600', selesai: 'bg-green-100 text-green-700' }
const PRIORITY_OPTIONS = ['Semua Prioritas', 'SANGAT TINGGI', 'TINGGI', 'SEDANG', 'NORMAL']

export default function SemualKegiatan() {
  const [loading, setLoading]           = useState(true)
  const [rows, setRows]                 = useState([])
  const [error, setError]               = useState('')
  const [activeTab, setActiveTab]       = useState('semua')
  const [search, setSearch]             = useState('')
  const [priorityFilter, setPriorityFilter] = useState('Semua Prioritas')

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
        .order('total_priority_score', { ascending: false, nullsFirst: false })

      if (!alive) return
      if (error) { setError(error.message || 'Gagal mengambil data'); setRows([]) }
      else setRows(data || [])
      setLoading(false)
    }
    load()
    return () => { alive = false }
  }, [])

  const counts = useMemo(() => {
    const result = { semua: rows.length, dalam_proses: 0, terlambat: 0, selesai: 0 }
    rows.forEach((row) => { const cat = getCategory(row); result[cat] = (result[cat] || 0) + 1 })
    return result
  }, [rows])

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      if (activeTab !== 'semua' && getCategory(row) !== activeTab) return false
      if (search.trim() && !String(row.judul || '').toLowerCase().includes(search.toLowerCase())) return false
      if (priorityFilter !== 'Semua Prioritas' && getPriorityClass(Number(row.total_priority_score || 0)) !== priorityFilter) return false
      return true
    })
  }, [rows, activeTab, search, priorityFilter])

  return (
    <section className="px-6 py-8 lg:px-10">
      <div className="mb-8">
        <h1 className="text-4xl font-black tracking-tight text-blue-950">Semua Kegiatan</h1>
        <p className="mt-2 text-slate-600">Kelola dan pantau semua kegiatan ASN Anda</p>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
          <input
            type="text" placeholder="Cari kegiatan..." value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-300"
          />
        </div>
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-300 cursor-pointer">
          {PRIORITY_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
        </select>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {TABS.map((tab) => (
          <TabButton key={tab} label={TAB_LABELS[tab]} count={counts[tab]}
            active={activeTab === tab} onClick={() => setActiveTab(tab)}
            countColor={TAB_COUNT_COLORS[tab]} />
        ))}
      </div>

      {/* List */}
      <div className="space-y-3">
        {loading && <div className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-500 shadow-sm">Memuat data kegiatan...</div>}
        {!loading && error && <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">{error}</div>}
        {!loading && !error && filtered.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-400 shadow-sm">
            <p className="text-4xl mb-3">📭</p>
            <p className="font-semibold">Tidak ada kegiatan ditemukan</p>
            <p className="text-sm mt-1">Coba ubah filter atau kata kunci pencarian</p>
          </div>
        )}
        {!loading && !error && filtered.map((row) => <KegiatanCard key={row.id} row={row} />)}
      </div>
    </section>
  )
}
