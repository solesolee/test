function getPriorityClass(score) {
  if (score >= 85) return 'SANGAT TINGGI'
  if (score >= 75) return 'TINGGI'
  if (score >= 51) return 'SEDANG'
  return 'NORMAL'
}

// Badge pill (teks kecil di samping judul)
function getBadgeStyle(priorityClass) {
  switch (priorityClass) {
    case 'SANGAT TINGGI': return 'bg-red-100 text-red-600'
    case 'TINGGI':        return 'bg-amber-100 text-amber-600'
    case 'SEDANG':        return 'bg-emerald-100 text-emerald-600'
    default:              return 'bg-green-100 text-green-600'
  }
}

// Kotak sisa hari di kanan — warna ikut prioritas
function getBoxStyle(priorityClass) {
  switch (priorityClass) {
    case 'SANGAT TINGGI': return 'bg-red-500'
    case 'TINGGI':        return 'bg-amber-400'
    case 'SEDANG':        return 'bg-emerald-500'
    default:              return 'bg-green-500'
  }
}

function formatDate(value) {
  if (!value) return '-'
  return new Date(value).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function daysLeft(deadline) {
  if (!deadline) return null
  const d = new Date(deadline)
  const now = new Date()
  const diff = d.setHours(0, 0, 0, 0) - now.setHours(0, 0, 0, 0)
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

export default function PriorityTaskCard({ row }) {
  const title         = row.judul
  const deadline      = row.deadline_at
  const priorityScore = Number(row.total_priority_score || 0)

  const priorityClass = getPriorityClass(priorityScore)
  const left          = daysLeft(deadline)

  return (
    <article className="bg-white border border-blue-100 rounded-3xl p-7 shadow-sm hover:shadow-md transition">
      <div className="flex items-center justify-between gap-6">

        {/* LEFT */}
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-4">
            <h3 className="text-2xl font-bold text-blue-950">
              {title}
            </h3>

            <span
              className={`px-4 py-1 rounded-full text-sm font-bold uppercase tracking-wide ${getBadgeStyle(priorityClass)}`}
            >
              {priorityClass}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-8 mt-4 text-slate-600">
            {/* Sisa hari */}
            <div className="flex items-center gap-2">
              <span className="text-lg">⏰</span>
              <span className="text-base">
                {left === null
                  ? '-'
                  : left < 0
                    ? `Terlewat ${Math.abs(left)} hari`
                    : `Sisa ${left} hari`}
              </span>
            </div>

            {/* Deadline */}
            <div className="flex items-center gap-2">
              <span className="text-lg">📅</span>
              <span className="text-base">
                Deadline: {formatDate(deadline)}
              </span>
            </div>
          </div>
        </div>

        {/* KOTAK KANAN — menampilkan sisa hari, warna ikut prioritas */}
        <div
          className={`w-24 h-24 rounded-2xl flex flex-col items-center justify-center text-white shrink-0 ${getBoxStyle(priorityClass)}`}
        >
          <span className="text-4xl font-black leading-none">
            {left === null ? '?' : Math.abs(left)}
          </span>
          <span className="text-xs font-semibold mt-1 opacity-90">
            {left !== null && left < 0 ? 'terlambat' : 'hari'}
          </span>
        </div>

      </div>
    </article>
  )
}
