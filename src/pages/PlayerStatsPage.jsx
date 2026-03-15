import { useEffect, useMemo, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { runSelect } from '../db/database'
import {
  calculateFantasyPointsForMatch,
  calculateMeter,
  getMeterColor,
} from '../utils/fantasyPoints'

const FORMATS = ['', 'T20', 'ODI', 'Test']

export default function PlayerStatsPage() {
  const { playerId } = useParams()
  const [player, setPlayer] = useState(null)
  const [rows, setRows] = useState([])
  const [formatFilter, setFormatFilter] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!playerId) return
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const [p] = await runSelect('SELECT * FROM Players WHERE id = ?', [
          playerId,
        ])
        if (cancelled) return
        setPlayer(p || null)

        const matches = await runSelect(
          `SELECT m.id AS match_id,
                  m.match_date,
                  m.format,
                  m.opposition,
                  m.venue,
                  b.id AS batting_id,
                  b.runs,
                  b.balls_faced,
                  b.fours,
                  b.sixes,
                  b.is_out,
                  b.batting_position,
                  bw.id AS bowling_id,
                  bw.overs,
                  bw.wickets,
                  bw.runs_given
           FROM Matches m
           LEFT JOIN BattingStats b
             ON b.match_id = m.id AND b.player_id = ?
           LEFT JOIN BowlingStats bw
             ON bw.match_id = m.id AND bw.player_id = ?
           ORDER BY m.match_date DESC, m.id DESC`,
          [playerId, playerId]
        )
        if (cancelled) return

        const enriched = matches.map((m) => {
          const batting = m.batting_id
            ? {
                match_id: m.match_id,
                runs: m.runs,
                balls_faced: m.balls_faced,
                fours: m.fours,
                sixes: m.sixes,
                is_out: m.is_out,
                batting_position: m.batting_position,
              }
            : null
          const bowling = m.bowling_id
            ? {
                match_id: m.match_id,
                overs: m.overs,
                wickets: m.wickets,
                runs_given: m.runs_given,
              }
            : null
          const fantasyPoints = calculateFantasyPointsForMatch({
            batting,
            bowling,
          })
          return {
            ...m,
            batting,
            bowling,
            fantasyPoints,
          }
        })
        setRows(enriched)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [playerId])

  const filteredRows = useMemo(
    () =>
      rows.filter((r) =>
        formatFilter ? r.format === formatFilter : true
      ),
    [rows, formatFilter]
  )

  const lastTen = filteredRows.slice(0, 10)
  const lastTenAvg =
    lastTen.length > 0
      ? lastTen.reduce((sum, r) => sum + r.fantasyPoints, 0) / lastTen.length
      : 0
  const careerAvg =
    filteredRows.length > 0
      ? filteredRows.reduce((sum, r) => sum + r.fantasyPoints, 0) /
        filteredRows.length
      : 0

  const formPercent = calculateMeter(lastTenAvg)
  const careerPercent = calculateMeter(careerAvg)
  const formColor = getMeterColor(formPercent)
  const careerColor = getMeterColor(careerPercent)

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-6 text-gray-400">Loading…</div>
    )
  }

  if (!player) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-6 text-gray-400">
        Player not found.{' '}
        <Link to="/squad" className="text-cricket-gold">
          Back to Squad
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-cricket-gold">
            {player.name}
          </h1>
          <p className="mt-1 text-sm text-gray-300">
            {player.role || 'Player'}{' '}
            {player.batting_style && `• ${player.batting_style} hand`}{' '}
            {player.bowling_style && `• ${player.bowling_style}`}
          </p>
        </div>
        <div className="text-right text-sm text-gray-300">
          <div>
            Jersey{' '}
            <span className="font-semibold text-cricket-gold">
              #{player.jersey_number ?? '—'}
            </span>
          </div>
          <Link
            to="/squad"
            className="mt-2 inline-flex rounded-lg border border-cricket-green/60 px-3 py-1.5 text-xs text-cricket-gold hover:bg-cricket-green/20"
          >
            ← Back to Squad
          </Link>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="text-sm text-gray-400">
          Format:{' '}
          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="ml-2 rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-sm text-white focus:border-cricket-gold focus:outline-none"
          >
            <option value="">All</option>
            {FORMATS.filter(Boolean).map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-cricket-green/40 bg-[#0a180a]/60 p-4">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-gray-300">Form Meter (last 10)</span>
            <span className="font-semibold text-cricket-gold">
              {formPercent.toFixed(0)}%
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-black/50">
            <div
              className={`h-2 rounded-full ${formColor}`}
              style={{ width: `${formPercent}%` }}
            />
          </div>
        </div>
        <div className="rounded-xl border border-cricket-green/40 bg-[#0a180a]/60 p-4">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-gray-300">Career Meter</span>
            <span className="font-semibold text-cricket-gold">
              {careerPercent.toFixed(0)}%
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-black/50">
            <div
              className={`h-2 rounded-full ${careerColor}`}
              style={{ width: `${careerPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mb-6 rounded-xl border border-cricket-green/40 bg-[#0a180a]/60 p-4">
        <h2 className="mb-3 text-sm font-semibold text-cricket-gold">
          Fantasy Points by Match
        </h2>
        {filteredRows.length === 0 ? (
          <p className="text-sm text-gray-400">
            No matches with stats in this format.
          </p>
        ) : (
          <div className="flex items-end gap-2 overflow-x-auto pb-1">
            {filteredRows.map((r) => {
              const pct = Math.min(
                100,
                Math.max(0, (r.fantasyPoints / 150) * 100)
              )
              const positive = r.fantasyPoints >= 0
              return (
                <div
                  key={r.match_id}
                  className="flex min-w-[32px] flex-col items-center text-center"
                >
                  <div className="mb-1 text-[10px] text-gray-400">
                    {r.match_date?.slice(5) || ''}
                  </div>
                  <div className="flex h-24 w-6 items-end rounded-full bg-black/40">
                    <div
                      className={`w-full rounded-full ${
                        positive ? 'bg-cricket-gold' : 'bg-red-500'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-1 text-[10px] text-gray-300">
                    {Math.round(r.fantasyPoints)}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-cricket-green/40 bg-[#0a180a]/60">
        <div className="border-b border-cricket-green/40 px-4 py-2 text-sm font-semibold text-cricket-gold">
          Match-by-match stats
        </div>
        {filteredRows.length === 0 ? (
          <div className="px-4 py-6 text-sm text-gray-400">
            No stats available.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-cricket-green/30 text-gray-400">
                  <th className="px-3 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">Format</th>
                  <th className="px-3 py-2 font-medium">Opposition</th>
                  <th className="px-3 py-2 font-medium text-center">R</th>
                  <th className="px-3 py-2 font-medium text-center">B</th>
                  <th className="px-3 py-2 font-medium text-center">4s</th>
                  <th className="px-3 py-2 font-medium text-center">6s</th>
                  <th className="px-3 py-2 font-medium text-center">Out</th>
                  <th className="px-3 py-2 font-medium text-center">Ov</th>
                  <th className="px-3 py-2 font-medium text-center">Wkts</th>
                  <th className="px-3 py-2 font-medium text-center">R</th>
                  <th className="px-3 py-2 font-medium text-center">FPts</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((r) => (
                  <tr
                    key={r.match_id}
                    className="border-b border-cricket-green/20 hover:bg-cricket-green/5"
                  >
                    <td className="px-3 py-2 text-white">{r.match_date}</td>
                    <td className="px-3 py-2 text-gray-300">{r.format}</td>
                    <td className="px-3 py-2 text-gray-300">
                      {r.opposition}
                    </td>
                    <td className="px-3 py-2 text-center text-white">
                      {r.batting?.runs ?? '—'}
                    </td>
                    <td className="px-3 py-2 text-center text-white">
                      {r.batting?.balls_faced ?? '—'}
                    </td>
                    <td className="px-3 py-2 text-center text-white">
                      {r.batting?.fours ?? '—'}
                    </td>
                    <td className="px-3 py-2 text-center text-white">
                      {r.batting?.sixes ?? '—'}
                    </td>
                    <td className="px-3 py-2 text-center text-white">
                      {r.batting
                        ? r.batting.is_out === 1
                          ? 'out'
                          : 'not out'
                        : '—'}
                    </td>
                    <td className="px-3 py-2 text-center text-white">
                      {r.bowling?.overs ?? '—'}
                    </td>
                    <td className="px-3 py-2 text-center text-white">
                      {r.bowling?.wickets ?? '—'}
                    </td>
                    <td className="px-3 py-2 text-center text-white">
                      {r.bowling?.runs_given ?? '—'}
                    </td>
                    <td className="px-3 py-2 text-center text-cricket-gold">
                      {Math.round(r.fantasyPoints)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

