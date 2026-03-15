import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { runSelect } from '../db/database'

export default function MatchViewPage() {
  const { matchId } = useParams()
  const [match, setMatch] = useState(null)
  const [playing11, setPlaying11] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!matchId) return
    let cancelled = false
    async function load() {
      try {
        const [m] = await runSelect('SELECT * FROM Matches WHERE id = ?', [
          matchId,
        ])
        if (cancelled) return
        setMatch(m || null)
        const p11 = await runSelect(
          `SELECT p.id, p.name, p.role, p11.batting_position
           FROM Playing11 p11
           JOIN Players p ON p.id = p11.player_id
           WHERE p11.match_id = ?
           ORDER BY p11.batting_position`,
          [matchId]
        )
        if (!cancelled) setPlaying11(p11)
      } catch (e) {
        if (!cancelled) setMatch(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [matchId])

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-6 text-gray-400">Loading…</div>
    )
  }
  if (!match) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-6 text-gray-400">
        Match not found. <Link to="/matches" className="text-cricket-gold">Back to Matches</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-cricket-gold">
          {match.opposition}
        </h1>
        <Link
          to="/matches"
          className="rounded border border-cricket-green/60 px-3 py-1.5 text-sm text-cricket-gold hover:bg-cricket-green/20"
        >
          ← Matches
        </Link>
      </div>

      <div className="space-y-4 rounded-xl border border-cricket-green/40 bg-[#0a180a]/60 p-6">
        <div className="grid grid-cols-2 gap-2 text-sm">
          <span className="text-gray-400">Format</span>
          <span className="text-white">{match.format}</span>
          <span className="text-gray-400">Date</span>
          <span className="text-white">{match.match_date}</span>
          <span className="text-gray-400">Venue</span>
          <span className="text-white">{match.venue ?? '—'}</span>
          <span className="text-gray-400">Location</span>
          <span className="text-white">{match.location_type ?? '—'}</span>
          <span className="text-gray-400">Result</span>
          <span className="text-white">{match.result ?? '—'}</span>
        </div>

        <div className="border-t border-cricket-green/30 pt-4">
          <h2 className="mb-2 text-sm font-medium text-cricket-gold">
            Playing 11
          </h2>
          {playing11.length === 0 ? (
            <p className="text-sm text-gray-400">
              No playing 11 set.{' '}
              <Link
                to={`/matches/${matchId}/playing11`}
                className="text-cricket-gold hover:underline"
              >
                Select Playing 11
              </Link>
            </p>
          ) : (
            <ol className="list-decimal list-inside space-y-1 text-sm text-white">
              {playing11.map((p) => (
                <li key={p.id}>
                  {p.name}
                  {p.role && (
                    <span className="ml-2 text-gray-400">({p.role})</span>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="flex gap-2 pt-2">
          <Link
            to={`/matches/${matchId}/playing11`}
            className="rounded-lg border border-cricket-green/60 px-3 py-2 text-sm text-cricket-gold hover:bg-cricket-green/20"
          >
            Select Playing 11
          </Link>
          <Link
            to={`/matches/${matchId}/stats`}
            className="rounded-lg border border-cricket-green/60 px-3 py-2 text-sm text-cricket-gold hover:bg-cricket-green/20"
          >
            Enter Stats
          </Link>
        </div>
      </div>
    </div>
  )
}
