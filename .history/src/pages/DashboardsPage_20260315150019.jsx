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
        const matches = await runSelect(`
          SELECT
            b.player_id,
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
          FROM Players p
          JOIN BattingStats b ON b.player_id = p.id
          JOIN Matches m ON m.id = b.match_id
          LEFT JOIN BowlingStats bw
            ON bw.player_id = p.id AND bw.match_id = m.id
        `)

        if (cancelled) return

        const oppSet = new Set(matches.map((m) => m.opposition))
        setOppositions(Array.from(oppSet).sort())

        const filtered = matches.filter((r) => {
          if (filterFormat && r.format !== filterFormat) return false
          if (filterRole && r.role !== filterRole) return false
          if (filterOpposition && r.opposition !== filterOpposition) return false
          if (filterLocation && r.location_type !== filterLocation) return false
          if (filterDateFrom && r.match_date < filterDateFrom) return false
          if (filterDateTo && r.match_date > filterDateTo) return false
          if (
            battingPosMin != null &&
            r.batting_position != null &&
            r.batting_position < battingPosMin
          )
            return false
          if (
            battingPosMax != null &&
            r.batting_position != null &&
            r.batting_position > battingPosMax
          )
            return false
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
          if (r.wickets != null) agg.wickets += r.wickets
          if (r.overs != null) agg.overs += r.overs
          if (r.runs_given != null) agg.runsGiven += r.runs_given

          const batting = {
            runs: r.runs,
            balls_faced: r.balls_faced,
            fours: r.fours,
            sixes: r.sixes,
            is_out: r.is_out,
          }
          const bowling =
            r.wickets != null || r.overs != null || r.runs_given != null
              ? {
                  wickets: r.wickets || 0,
                  overs: r.overs || 0,
                  runs_given: r.runs_given || 0,
                }
              : null
          agg.fantasyTotal += calculateFantasyPointsForMatch({
            batting,
            bowling,
          })
        })

        const result = Array.from(byPlayer.values()).map((p) => {
          const batAvg =
            p.matches > 0 && p.balls > 0 ? (p.runs * 1.0) / p.matches : 0
          const sr = p.balls > 0 ? (p.runs * 100.0) / p.balls : 0
          const bowlAvgWkts = p.matches > 0 ? p.wickets / p.matches : 0
          const econ = p.overs > 0 ? p.runsGiven / p.overs : 0
          return {
            playerId: p.playerId,
            name: p.name,
            role: p.role,
            matches: p.matches,
            runs: p.runs,
            batAvg: batAvg,
            strikeRate: sr,
            wickets: p.wickets,
            wicketsPerMatch: bowlAvgWkts,
            economy: econ,
            fantasyTotal: p.fantasyTotal,
          }
        })

        setRows(result)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [
    filterFormat,
    filterRole,
    filterOpposition,
    filterDateFrom,
    filterDateTo,
    filterLocation,
    battingPosMin,
    battingPosMax,
  ])

  return { loading, rows, oppositions }
}

function StatsTable({ rows, sortBy, sortDir, onSort }) {
  const sorted = useMemo(() => {
    if (!sortBy) return rows
    const dir = sortDir === 'desc' ? -1 : 1
    return [...rows].sort((a, b) => {
      const va = a[sortBy]
      const vb = b[sortBy]
      if (typeof va === 'number' && typeof vb === 'number') {
        return (va - vb) * dir
      }
      return String(va || '').localeCompare(String(vb || '')) * dir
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
    { key: 'wicketsPerMatch', label: 'Wkts/Match' },
    { key: 'economy', label: 'Econ' },
    { key: 'fantasyTotal', label: 'Fantasy Pts' },
  ]

  const sortIndicator = (key) =>
    sortBy === key ? (sortDir === 'asc' ? '▲' : '▼') : ''

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-cricket-green/40 text-gray-400">
            {headers.map((h) => (
              <th
                key={h.key}
                className="cursor-pointer px-3 py-2 font-medium hover:text-cricket-gold"
                onClick={() =>
                  onSort(
                    h.key,
                    sortBy === h.key && sortDir === 'asc' ? 'desc' : 'asc',
                  )
                }
              >
                <span className="inline-flex items-center gap-1">
                  {h.label}
                  <span className="text-[9px]">{sortIndicator(h.key)}</span>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr
              key={r.playerId}
              className="border-b border-cricket-green/20 hover:bg-cricket-green/5"
            >
              <td className="px-3 py-2 text-white">{r.name}</td>
              <td className="px-3 py-2 text-gray-300">{r.role}</td>
              <td className="px-3 py-2 text-center text-white">{r.matches}</td>
              <td className="px-3 py-2 text-center text-white">{r.runs}</td>
              <td className="px-3 py-2 text-center text-white">
                {r.batAvg.toFixed(1)}
              </td>
              <td className="px-3 py-2 text-center text-white">
                {r.strikeRate.toFixed(1)}
              </td>
              <td className="px-3 py-2 text-center text-white">
                {r.wickets}
              </td>
              <td className="px-3 py-2 text-center text-white">
                {r.wicketsPerMatch.toFixed(2)}
              </td>
              <td className="px-3 py-2 text-center text-white">
                {r.economy.toFixed(2)}
              </td>
              <td className="px-3 py-2 text-center text-cricket-gold">
                {Math.round(r.fantasyTotal)}
              </td>
            </tr>
          ))}
          {sorted.length === 0 && (
            <tr>
              <td
                colSpan={headers.length}
                className="px-3 py-4 text-center text-gray-400"
              >
                No data for current filters.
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
    const [minStr, maxStr] = posRange.split('-')
    return [
      Number.isNaN(parseInt(minStr, 10)) ? null : parseInt(minStr, 10),
      Number.isNaN(parseInt(maxStr, 10)) ? null : parseInt(maxStr, 10),
    ]
  }, [posRange])

  const { loading, rows, oppositions } = useAggregatedStats({
    filterFormat: format,
    filterRole: role,
    filterOpposition: activeTab === 2 ? opposition : '',
    filterDateFrom: activeTab === 3 ? dateFrom : '',
    filterDateTo: activeTab === 3 ? dateTo : '',
    filterLocation: activeTab === 4 ? locationType : '',
    battingPosMin: activeTab === 5 ? batMin : null,
    battingPosMax: activeTab === 5 ? batMax : null,
  })

  const topCards = useMemo(() => {
    if (!rows.length) {
      return {
        matches: 0,
        runs: 0,
        wickets: 0,
        sr: 0,
        econ: 0,
      }
    }
    const totMatches = rows.reduce((s, r) => s + r.matches, 0)
    const totRuns = rows.reduce((s, r) => s + r.runs, 0)
    const totBalls = rows.reduce((s, r) => s + r.bats * 0 + r.balls, 0) // placeholder, we'll recompute
    const totWkts = rows.reduce((s, r) => s + r.wickets, 0)
    const totOvers = rows.reduce((s, r) => s + r.economy * 0 + r.overs, 0) // overs approximated from economy we stored per player
    const avgSr = rows.reduce((s, r) => s + r.strikeRate, 0) / rows.length
    const avgEcon = rows.reduce((s, r) => s + r.economy, 0) / rows.length
    return {
      matches: totMatches,
      runs: totRuns,
      wickets: totWkts,
      sr: avgSr,
      econ: avgEcon,
    }
  }, [rows])

  const handleExport = () => {
    if (!rows.length) return
    exportToCsv(`dashboard_tab${activeTab}.csv`, rows)
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-cricket-gold">Dashboards</h1>
        <button
          type="button"
          onClick={handleExport}
          className="rounded-lg border border-cricket-gold px-3 py-1.5 text-xs font-semibold text-cricket-gold hover:bg-cricket-gold/10"
        >
          Export CSV
        </button>
      </div>

      <div className="mb-4 inline-flex rounded-lg border border-cricket-green/60 bg-black/40 p-1 text-xs">
        {[
          'Overall Career',
          'vs Opposition',
          'By Date Range',
          'Home vs Away',
          'Format + Position',
        ].map((label, idx) => {
          const tab = idx + 1
          const active = activeTab === tab
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-md px-3 py-1.5 ${
                active
                  ? 'bg-cricket-gold text-black'
                  : 'text-gray-300 hover:bg-cricket-green/20'
              }`}
            >
              {label}
            </button>
          )
        })}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3 text-xs text-gray-300">
        <label className="flex items-center gap-2">
          Format
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-xs text-white focus:border-cricket-gold focus:outline-none"
          >
            <option value="">All</option>
            {FORMATS.filter(Boolean).map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          Role
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-xs text-white focus:border-cricket-gold focus:outline-none"
          >
            <option value="">All</option>
            {ROLES.filter(Boolean).map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>

        {activeTab === 2 && (
          <label className="flex items-center gap-2">
            Opposition
            <select
              value={opposition}
              onChange={(e) => setOpposition(e.target.value)}
              className="min-w-[120px] rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-xs text-white focus:border-cricket-gold focus:outline-none"
            >
              <option value="">All</option>
              {oppositions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>
        )}

        {activeTab === 3 && (
          <>
            <label className="flex items-center gap-2">
              From
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-xs text-white focus:border-cricket-gold focus:outline-none"
              />
            </label>
            <label className="flex items-center gap-2">
              To
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-xs text-white focus:border-cricket-gold focus:outline-none"
              />
            </label>
          </>
        )}

        {activeTab === 4 && (
          <label className="flex items-center gap-2">
            Location
            <select
              value={locationType}
              onChange={(e) => setLocationType(e.target.value)}
              className="rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-xs text-white focus:border-cricket-gold focus:outline-none"
            >
              <option value="">All</option>
              <option value="Home">Home</option>
              <option value="Away">Away</option>
            </select>
          </label>
        )}

        {activeTab === 5 && (
          <label className="flex items-center gap-2">
            Batting Positions
            <select
              value={posRange}
              onChange={(e) => setPosRange(e.target.value)}
              className="rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-xs text-white focus:border-cricket-gold focus:outline-none"
            >
              <option value="1-3">1–3 (Openers)</option>
              <option value="4-6">4–6 (Middle Order)</option>
              <option value="7-11">7–11 (Lower)</option>
              <option value="1-11">All</option>
            </select>
          </label>
        )}
      </div>

      <div className="mb-4 grid gap-3 md:grid-cols-5">
        <div className="rounded-lg border border-cricket-green/40 bg-[#0a180a]/70 p-3">
          <div className="text-[11px] text-gray-400">Total Matches</div>
          <div className="mt-1 text-lg font-semibold text-cricket-gold">
            {topCards.matches}
          </div>
        </div>
        <div className="rounded-lg border border-cricket-green/40 bg-[#0a180a]/70 p-3">
          <div className="text-[11px] text-gray-400">Total Runs</div>
          <div className="mt-1 text-lg font-semibold text-cricket-gold">
            {topCards.runs}
          </div>
        </div>
        <div className="rounded-lg border border-cricket-green/40 bg-[#0a180a]/70 p-3">
          <div className="text-[11px] text-gray-400">Total Wickets</div>
          <div className="mt-1 text-lg font-semibold text-cricket-gold">
            {topCards.wickets}
          </div>
        </div>
        <div className="rounded-lg border border-cricket-green/40 bg-[#0a180a]/70 p-3">
          <div className="text-[11px] text-gray-400">Avg Batting SR</div>
          <div className="mt-1 text-lg font-semibold text-cricket-gold">
            {topCards.sr.toFixed(1)}
          </div>
        </div>
        <div className="rounded-lg border border-cricket-green/40 bg-[#0a180a]/70 p-3">
          <div className="text-[11px] text-gray-400">Avg Economy</div>
          <div className="mt-1 text-lg font-semibold text-cricket-gold">
            {topCards.econ.toFixed(2)}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-cricket-green/40 bg-[#0a180a]/70 p-3">
        {loading ? (
          <div className="py-8 text-center text-gray-400">Loading…</div>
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

