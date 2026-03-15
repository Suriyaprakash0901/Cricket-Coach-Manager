import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { runSelect } from '../db/database'

const FORMATS = ['', 'T20', 'ODI', 'Test']

export default function MatchesListPage() {
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [formatFilter, setFormatFilter] = useState('')
  const [oppositionFilter, setOppositionFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const loadMatches = useCallback(async () => {
    setLoading(true)
    try {
      const rows = await runSelect(
        'SELECT * FROM Matches ORDER BY match_date DESC, id DESC'
      )
      setMatches(rows)
    } catch (e) {
      console.error(e)
      setMatches([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadMatches()
  }, [loadMatches])

  const filtered = matches.filter((m) => {
    if (formatFilter && m.format !== formatFilter) return false
    if (oppositionFilter && !String(m.opposition).toLowerCase().includes(oppositionFilter.toLowerCase())) return false
    if (dateFrom && m.match_date < dateFrom) return false
    if (dateTo && m.match_date > dateTo) return false
    return true
  })

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-cricket-gold">Matches</h1>
        <Link
          to="/matches/new"
          className="rounded-lg bg-cricket-gold px-4 py-2 text-sm font-semibold text-black hover:bg-amber-400"
        >
          New Match
        </Link>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-cricket-green/30 bg-[#0a180a]/40 p-3">
        <span className="text-sm text-gray-400">Filters:</span>
        <select
          value={formatFilter}
          onChange={(e) => setFormatFilter(e.target.value)}
          className="rounded border border-cricket-green/40 bg-black/40 px-2 py-1.5 text-sm text-white focus:border-cricket-gold focus:outline-none"
        >
          <option value="">All formats</option>
          {FORMATS.filter(Boolean).map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={oppositionFilter}
          onChange={(e) => setOppositionFilter(e.target.value)}
          placeholder="Opposition"
          className="rounded border border-cricket-green/40 bg-black/40 px-2 py-1.5 text-sm text-white placeholder-gray-500 focus:border-cricket-gold focus:outline-none w-36"
        />
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="rounded border border-cricket-green/40 bg-black/40 px-2 py-1.5 text-sm text-white focus:border-cricket-gold focus:outline-none"
        />
        <span className="text-gray-500">–</span>
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="rounded border border-cricket-green/40 bg-black/40 px-2 py-1.5 text-sm text-white focus:border-cricket-gold focus:outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-cricket-green/40 bg-[#0a180a]/60">
        {loading ? (
          <div className="py-12 text-center text-gray-400">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-gray-400">
            No matches found. Create a new match to get started.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-cricket-green/40 bg-cricket-green/10">
                <th className="px-4 py-3 font-medium text-cricket-gold">Date</th>
                <th className="px-4 py-3 font-medium text-cricket-gold">
                  Opposition
                </th>
                <th className="px-4 py-3 font-medium text-cricket-gold">
                  Format
                </th>
                <th className="px-4 py-3 font-medium text-cricket-gold">Venue</th>
                <th className="px-4 py-3 font-medium text-cricket-gold">
                  Home/Away
                </th>
                <th className="px-4 py-3 font-medium text-cricket-gold">
                  Result
                </th>
                <th className="px-4 py-3 font-medium text-cricket-gold">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr
                  key={m.id}
                  className="border-b border-cricket-green/20 hover:bg-cricket-green/5"
                >
                  <td className="px-4 py-3 text-white">{m.match_date}</td>
                  <td className="px-4 py-3 text-white">{m.opposition}</td>
                  <td className="px-4 py-3 text-gray-300">{m.format}</td>
                  <td className="px-4 py-3 text-gray-300">
                    {m.venue ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-300">
                    {m.location_type ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-300">{m.result ?? '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        to={`/matches/${m.id}/playing11`}
                        className="rounded border border-cricket-green/60 px-2 py-1 text-xs text-cricket-gold hover:bg-cricket-green/20"
                      >
                        Select Playing 11
                      </Link>
                      <Link
                        to={`/matches/${m.id}/stats`}
                        className="rounded border border-cricket-green/60 px-2 py-1 text-xs text-cricket-gold hover:bg-cricket-green/20"
                      >
                        Enter Stats
                      </Link>
                      <Link
                        to={`/matches/${m.id}`}
                        className="rounded border border-cricket-green/60 px-2 py-1 text-xs text-cricket-gold hover:bg-cricket-green/20"
                      >
                        View
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
