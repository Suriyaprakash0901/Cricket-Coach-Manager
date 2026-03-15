import { useEffect, useMemo, useState } from 'react'
import { runSelect } from '../db/database'
import { calculateFantasyPointsForMatch } from '../utils/fantasyPoints'
import { exportToCsv } from '../utils/csvExport'

const ROLES = ['', 'Batsman', 'Bowler', 'AllRounder', 'WicketKeeper']
const FORMATS = ['', 'T20', 'ODI', 'Test']

function useAggregatedStats({
  filterFormat,
  filterRole,
  filterOpposition,
  filterDateFrom,
  filterDateTo,
  filterLocation,
  battingPosMin,
  battingPosMax,
}) {
  const [loading, setLoading] = useState(true)
  const [rows, setRows] = useState([])
  const [oppositions, setOppositions] = useState([])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        // Fix: Start from Playing11 to include all played players, LEFT JOIN stats
        const matches = await runSelect(`
          SELECT
            p11.player_id,
            p.name,
            p.role,
            p.jersey_number,
            m.id AS match_id,
            m.format,
            m.location_type,
            m.opposition,
            m.match_date,
            b.runs,
            b.balls_faced,
            b.fours,
            b.sixes,
            b.is_out,
            b.batting_position,
            bw.overs,
            bw.wickets,
            bw.runs_given
          FROM Playing11 p11
          JOIN Players p ON p.id = p11.player_id
          JOIN Matches m ON m.id = p11.match_id
          LEFT JOIN BattingStats b ON b.match_id = m.id AND b.player_id = p11.player_id
          LEFT JOIN BowlingStats bw ON bw.match_id = m.id AND bw.player_id = p11.player_id
        `)

        if (cancelled) return

        // Oppositions from data
        const oppSet = new Set(matches.map((m) => m.opposition))
        setOppositions(Array.from(oppSet).sort())

        const filtered = matches.filter((r) => {
          if (filterFormat && r.format !== filterFormat) return false
          if (filterRole && r.role !== filterRole) return false
          if (filterOpposition && r.opposition !== filterOpposition) return false
          if (filterLocation && r.location_type !== filterLocation) return false
          if (filterDateFrom && r.match_date < filterDateFrom) return false
          if (filterDateTo && r.match_date > filterDateTo) return false
          if (battingPosMin != null && r.batting_position != null && r.batting_position < battingPosMin) return false
          if (battingPosMax != null && r.batting_position != null && r.batting_position > battingPosMax) return false
          return true
        })

        const byPlayer = new Map()

        filtered.forEach((r) => {
          const key = r.player_id
          if (!byPlayer.has(key)) {
            byPlayer.set(key, {
              playerId: r.player_id,
              name: r.name,
              role: r.role,
              jersey: r.jersey_number,
              matches: 0,
              runs: 0,
              dismissals: 0,
              balls: 0,
              wickets: 0,
              overs: 0,
              runsGiven: 0,
              fantasyTotal: 0,
            })
          }
          const agg = byPlayer.get(key)
          agg.matches += 1
          agg.runs += r.runs || 0
          agg.balls += r.balls_faced || 0
          if (r.is_out === 1) agg.dismissals += 1  // Fix: track dismissals
          agg.wickets += r.wickets || 0
          agg.overs += r.overs || 0
          agg.runsGiven += r.runs_given || 0

          // FP per match
          const batting = r.runs != null ? {
            runs: r.runs,
            balls_faced: r.balls_faced || 0,
            fours: r.fours || 0,
            sixes: r.sixes || 0,
            is_out: r.is_out === 1,
          } : null
          const bowling = (r.wickets > 0 || r.overs > 0 || r.runs_given > 0) ? {
            wickets: r.wickets || 0,
            overs: r.overs || 0,
            runsGiven: r.runs_given || 0,
          } : null
          agg.fantasyTotal += calculateFantasyPointsForMatch({ batting, bowling })
        })

        const result = Array.from(byPlayer.values()).map((p) => {
          // Fix: Proper avgs
          const batAvg = p.dismissals > 0 ? p.runs / p.dismissals : p.runs / p.matches || 0
          const sr = p.balls > 0 ? (p.runs / p.balls) * 100 : 0
          const wktsPerMatch = p.matches > 0 ? p.wickets / p.matches : 0
          const econ = p.overs > 0 ? p.runsGiven / p.overs : 0
          return {
            playerId: p.playerId,
            name: p.name,
            role: p.role,
            matches: p.matches,
            runs: p.runs,
            batAvg,
            strikeRate: sr,
            wickets: p.wickets,
            wicketsPerMatch: wktsPerMatch,
            economy: econ,
            fantasyTotal: p.fantasyTotal,
          }
        })

        setRows(result)
      } catch (e) {
        console.error(e)
        setRows([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [
    filterFormat, filterRole, filterOpposition, filterDateFrom, filterDateTo,
    filterLocation, battingPosMin, battingPosMax,
  ])

  return { loading, rows, oppositions }
}

function StatsTable({ rows, sortBy, sortDir, onSort }) {
  const sorted = useMemo(() => {
    if (!rows.length || !sortBy) return rows
    const dir = sortDir === 'desc' ? -1 : 1
    return [...rows].sort((a, b) => {
      let va = a[sortBy], vb = b[sortBy]
      if (va == null) va = 0
      if (vb == null) vb = 0
      if (typeof va === 'number' && typeof vb === 'number') {
        return (va - vb) * dir
      }
      return String(va).localeCompare(String(vb)) * dir
    })
  }, [rows, sortBy, sortDir])

  const headers = [
    { key: 'name', label: 'Player' },
    { key: 'role', label: 'Role' },
    { key: 'matches', label: 'Matches' },
    { key: 'runs', label: 'Runs' },
    { key: 'batAvg', label: 'Avg' },
    { key: 'strikeRate', label: 'SR' },
    { key: 'wickets', label: 'Wkts' },
    { key: 'wicketsPerMatch', label: 'Avg Wkts/M' },
    { key: 'economy', label: 'Econ' },
    { key: 'fantasyTotal', label: 'Fantasy Pts Total' },
  ]

  const sortIndicator = (key) => sortBy === key ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''

  return (
    <div className="rounded-lg border border-cricket-green/40 overflow-hidden bg-[#0a180a]/60">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-cricket-green/40 bg-cricket-green/10">
            {headers.map((h) => (
              <th
                key={h.key}
                className="cursor-pointer px-4 py-3 font-medium text-cricket-gold hover:bg-cricket-green/20"
                onClick={() => onSort(h.key, sortBy === h.key && sortDir === 'asc' ? 'desc' : 'asc')}
              >
                <span className="inline-flex items-center gap-1">
                  {h.label}{sortIndicator(h.key)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.playerId} className="border-b border-cricket-green/20 hover:bg-cricket-green/5">
              <td className="px-4 py-3 font-medium text-white">{r.name}</td>
              <td className="px-4 py-3 text-gray-300">{r.role ?? '—'}</td>
              <td className="px-4 py-3 text-center text-white">{r.matches}</td>
              <td className="px-4 py-3 text-center text-white">{r.runs.toLocaleString()}</td>
              <td className="px-4 py-3 text-center text-white">{r.batAvg.toFixed(1)}</td>
              <td className="px-4 py-3 text-center text-white">{r.strikeRate.toFixed(1)}</td>
              <td className="px-4 py-3 text-center text-white">{r.wickets}</td>
              <td className="px-4 py-3 text-center text-white">{r.wicketsPerMatch.toFixed(2)}</td>
              <td className="px-4 py-3 text-center text-white">{r.economy.toFixed(2)}</td>
              <td className="px-4 py-3 text-center font-semibold text-cricket-gold">{Math.round(r.fantasyTotal)}</td>
            </tr>
          ))}
          {sorted.length === 0 && (
            <tr>
              <td colSpan={headers.length} className="px-4 py-12 text-center text-gray-400 text-lg">
                No data matching filters. Enter more stats!
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export default function DashboardsPage() {
  const [activeTab, setActiveTab] = useState(1)
  const [format, setFormat] = useState('')
  const [role, setRole] = useState('')
  const [opposition, setOpposition] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [locationType, setLocationType] = useState('')
  const [posRange, setPosRange] = useState('1-11')
  const [sortBy, setSortBy] = useState('fantasyTotal')
  const [sortDir, setSortDir] = useState('desc')

  const [batMin, batMax] = useMemo(() => {
    const [minStr, maxStr] = posRange.split('-').map(Number)
    return [isNaN(minStr) ? null : minStr, isNaN(maxStr) ? null : maxStr]
  }, [posRange])

  const { loading, rows, oppositions } = useAggregatedStats({
    filterFormat: activeTab === 1 || activeTab === 5 ? format : '',
    filterRole,
    filterOpposition: activeTab === 2 ? opposition : '',
    filterDateFrom: activeTab === 3 ? dateFrom : '',
    filterDateTo: activeTab === 3 ? dateTo : '',
    filterLocation: activeTab === 4 ? locationType : '',
    battingPosMin: activeTab === 5 ? batMin : null,
    battingPosMax: activeTab === 5 ? batMax : null,
  })

  // Fix: Correct top cards aggregation
  const topCards = useMemo(() => {
    if (!rows.length) return { matches: 0, runs: 0, wickets: 0, sr: 0, econ: 0 }
    const tot = rows.reduce((acc, r) => ({
      matches: acc.matches + r.matches,
      runs: acc.runs + r.runs,
      balls: acc.balls + (r.strikeRate > 0 && r.balls ? (r.runs / (r.strikeRate / 100)) : 0), // approx reverse SR if needed, but use direct sum if stored
      wickets: acc.wickets + r.wickets,
      overs: acc.overs + (r.overs || (r.economy > 0 ? r.runsGiven / r.economy : 0)), // approx
      runsGiven: acc.runsGiven + (r.economy * r.overs || 0),
    }), { matches: 0, runs: 0, balls: 0, wickets: 0, overs: 0, runsGiven: 0 })

    const sr = tot.balls > 0 ? (tot.runs / tot.balls) * 100 : 0
    const econ = tot.overs > 0 ? tot.runsGiven / tot.overs : 0
    return {
      matches: tot.matches,
      runs: tot.runs,
      wickets: tot.wickets,
      sr,
      econ,
    }
  }, [rows])

  const handleExport = () => exportToCsv(`dashboards_tab_${activeTab}_${new Date().toISOString().slice(0,10)}.csv`, rows)

  const tabLabels = [
    'Overall Career Performance',
    'Performance vs Opposition',
    'Performance by Date Range',
    'Home vs Away',
    'Format + Position Wise',
  ]

  return (
    <div className="mx-auto max-w-7xl px-6 py-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cricket-gold">Dashboards</h1>
        <button
          onClick={handleExport}
          disabled={loading || !rows.length}
          className="rounded-lg bg-cricket-gold px-6 py-2 text-sm font-semibold text-black hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          📊 Export CSV
        </button>
      </div>

      {/* Tab buttons */}
      <div className="mb-6 inline-flex rounded-xl border-2 border-cricket-green/50 bg-[#0a180a]/80 p-1">
        {tabLabels.map((label, idx) => {
          const tab = idx + 1
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all ${
                activeTab === tab
                  ? 'bg-cricket-gold text-black shadow-md'
                  : 'text-gray-300 hover:bg-cricket-green/20 hover:text-white'
              }`}
            >
              Tab {tab}
            </button>
          )
        })}
      </div>

      {/* Filters - conditional per tab */}
      <div className="mb-6 flex flex-wrap gap-4 rounded-lg border border-cricket-green/30 bg-black/30 p-4 text-sm">
        <label className="flex items-center gap-2">
          <span className="text-gray-300 whitespace-nowrap">Format:</span>
          <select value={format} onChange={(e) => setFormat(e.target.value)} className="rounded-lg border border-cricket-green/40 bg-black/50 px-3 py-1.5 text-white focus:border-cricket-gold focus:ring-1 focus:ring-cricket-gold">
            <option value="">All</option>
            {FORMATS.filter(Boolean).map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="text-gray-300 whitespace-nowrap">Role:</span>
          <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded-lg border border-cricket-green/40 bg-black/50 px-3 py-1.5 text-white focus:border-cricket-gold focus:ring-1 focus:ring-cricket-gold">
            <option value="">All</option>
            {ROLES.filter(Boolean).map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>

        {activeTab === 2 && (
          <label className="flex items-center gap-2">
            <span className="text-gray-300 whitespace-nowrap">Opposition:</span>
            <select value={opposition} onChange={(e) => setOpposition(e.target.value)} className="min-w-[140px] rounded-lg border border-cricket-green/40 bg-black/50 px-3 py-1.5 text-white focus:border-cricket-gold focus:ring-1 focus:ring-cricket-gold">
              <option value="">All Oppositions</option>
              {oppositions.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
        )}

        {activeTab === 3 && (
          <>
            <label className="flex items-center gap-2">
              <span className="text-gray-300">From:</span>
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="rounded-lg border border-cricket-green/40 bg-black/50 px-3 py-1.5 text-white focus:border-cricket-gold focus:ring-1 focus:ring-cricket-gold" />
            </label>
            <span className="text-gray-400">to</span>
            <label className="flex items-center gap-2">
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="rounded-lg border border-cricket-green/40 bg-black/50 px-3 py-1.5 text-white focus:border-cricket-gold focus:ring-1 focus:ring-cricket-gold" />
            </label>
          </>
        )}

        {activeTab === 4 && (
          <label className="flex items-center gap-2">
            <span className="text-gray-300 whitespace-nowrap">Type:</span>
            <select value={locationType} onChange={(e) => setLocationType(e.target.value)} className="rounded-lg border border-cricket-green/40 bg-black/50 px-3 py-1.5 text-white focus:border-cricket-gold focus:ring-1 focus:ring-cricket-gold">
              <option value="">All</option>
              <option value="Home">🏠 Home</option>
              <option value="Away">✈️ Away</option>
            </select>
          </label>
        )}

        {activeTab === 5 && (
          <label className="flex items-center gap-2">
            <span className="text-gray-300 whitespace-nowrap">Bat Pos:</span>
            <select value={posRange} onChange={(e) => setPosRange(e.target.value)} className="rounded-lg border border-cricket-green/40 bg-black/50 px-3 py-1.5 text-white focus:border-cricket-gold focus:ring-1 focus:ring-cricket-gold">
              <option value="1-11">All Positions</option>
              <option value="1-3">1-3 (Openers)</option>
              <option value="4-6">4-6 (Middle)</option>
              <option value="7-11">7-11 (Lower Order)</option>
            </select>
          </label>
        )}
      </div>

      {/* Top Stats Cards - only Tab 1 */}
      {activeTab === 1 && (
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="group rounded-xl border border-cricket-green/40 bg-gradient-to-b from-cricket-green/10 to-transparent p-6 shadow-lg hover:shadow-xl transition-all">
            <div className="text-sm font-medium text-gray-300 uppercase tracking-wider">Total Matches</div>
            <div className="mt-2 text-3xl font-black text-cricket-gold">{topCards.matches.toLocaleString()}</div>
          </div>
          <div className="group rounded-xl border border-cricket-green/40 bg-gradient-to-b from-cricket-green/10 to-transparent p-6 shadow-lg hover:shadow-xl transition-all">
            <div className="text-sm font-medium text-gray-300 uppercase tracking-wider">Total Runs</div>
            <div className="mt-2 text-3xl font-black text-cricket-gold">{topCards.runs.toLocaleString()}</div>
          </div>
          <div className="group rounded-xl border border-cricket-green/40 bg-gradient-to-b from-cricket-green/10 to-transparent p-6 shadow-lg hover:shadow-xl transition-all">
            <div className="text-sm font-medium text-gray-300 uppercase tracking-wider">Total Wickets</div>
            <div className="mt-2 text-3xl font-black text-cricket-gold">{topCards.wickets.toLocaleString()}</div>
          </div>
          <div className="group rounded-xl border border-cricket-green/40 bg-gradient-to-b from-cricket-green/10 to-transparent p-6 shadow-lg hover:shadow-xl transition-all">
            <div className="text-sm font-medium text-gray-300 uppercase tracking-wider">Avg SR</div>
            <div className="mt-2 text-3xl font-black text-cricket-gold">{topCards.sr.toFixed(1)}%</div>
          </div>
          <div className="group rounded-xl border border-cricket-green/40 bg-gradient-to-b from-cricket-green/10 to-transparent p-6 shadow-lg hover:shadow-xl transition-all">
            <div className="text-sm font-medium text-gray-300 uppercase tracking-wider">Avg Econ</div>
            <div className="mt-2 text-3xl font-black text-cricket-gold">{topCards.econ.toFixed(2)}</div>
          </div>
        </div>
      )}

      {/* Main Stats Table */}
      <div className="rounded-2xl border-2 border-cricket-green/50 bg-gradient-to-b from-[#0a180a]/80 shadow-2xl">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="text-lg text-gray-400">Loading stats...</div>
          </div>
        ) : (
          <StatsTable
            rows={rows}
            sortBy={sortBy}
            sortDir={sortDir}
            onSort={(key, dir) => {
              setSortBy(key)
              setSortDir(dir)
            }}
          />
        )}
      </div>
    </div>
  )
}
