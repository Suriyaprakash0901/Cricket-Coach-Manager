import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { runSelect, runWrite } from '../db/database'

export default function EnterStatsPage() {
  const { matchId } = useParams()
  const [match, setMatch] = useState(null)
  const [playing11, setPlaying11] = useState([])
  const [battingStats, setBattingStats] = useState({})
  const [bowlingStats, setBowlingStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState(false)
   const [activeTab, setActiveTab] = useState('batting')
   const [error, setError] = useState('')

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
        if (cancelled) return
        setPlaying11(p11)
        const bat = await runSelect(
          'SELECT * FROM BattingStats WHERE match_id = ?',
          [matchId]
        )
        const bowl = await runSelect(
          'SELECT * FROM BowlingStats WHERE match_id = ?',
          [matchId]
        )
        if (cancelled) return
        const batMap = {}
        bat.forEach((r) => {
          batMap[r.player_id] = r
        })
        const bowlMap = {}
        bowl.forEach((r) => {
          bowlMap[r.player_id] = r
        })
        setBattingStats(batMap)
        setBowlingStats(bowlMap)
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

  function setBat(playerId, field, value) {
    setBattingStats((prev) => ({
      ...prev,
      [playerId]: {
        ...(prev[playerId] || {}),
        [field]: value,
      },
    }))
  }

  function setBowl(playerId, field, value) {
    setBowlingStats((prev) => ({
      ...prev,
      [playerId]: {
        ...(prev[playerId] || {}),
        [field]: value,
      },
    }))
  }

  async function handleSave() {
    if (!matchId) return
    try {
      setError('')
      for (const p of playing11) {
        const b = battingStats[p.id]
        if (!b) continue
        const runs = b.runs ?? 0
        const fours = b.fours ?? 0
        const sixes = b.sixes ?? 0
        const minBoundaryRuns = fours * 4 + sixes * 6
        if (runs < minBoundaryRuns) {
          setError(
            `Runs for ${p.name} cannot be less than 4s*4 + 6s*6 (${minBoundaryRuns}).`
          )
          return
        }
      }

      await runWrite('DELETE FROM BattingStats WHERE match_id = ?', [matchId])
      await runWrite('DELETE FROM BowlingStats WHERE match_id = ?', [matchId])
      for (const p of playing11) {
        const b = battingStats[p.id]
        if (b && (b.runs != null || b.balls_faced != null)) {
          await runWrite(
            `INSERT INTO BattingStats (match_id, player_id, runs, balls_faced, fours, sixes, is_out, batting_position)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              matchId,
              p.id,
              b.runs ?? 0,
              b.balls_faced ?? 0,
              b.fours ?? 0,
              b.sixes ?? 0,
              b.is_out !== 0 ? 1 : 0,
              b.batting_position ?? null,
            ]
          )
        }
        const bw = bowlingStats[p.id]
        if (bw && (bw.overs != null || bw.wickets != null || bw.runs_given != null)) {
          await runWrite(
            `INSERT INTO BowlingStats (match_id, player_id, overs, wickets, runs_given)
             VALUES (?, ?, ?, ?, ?)`,
            [
              matchId,
              p.id,
              bw.overs ?? 0,
              bw.wickets ?? 0,
              bw.runs_given ?? 0,
            ]
          )
        }
      }
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (e) {
      console.error(e)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-6 text-gray-400">Loading…</div>
    )
  }
  if (!match) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-6 text-gray-400">
        Match not found. <Link to="/matches" className="text-cricket-gold">Back to Matches</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-cricket-gold">
          Enter Stats — {match.opposition}
        </h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSave}
            className="rounded-lg bg-cricket-gold px-4 py-2 text-sm font-semibold text-black hover:bg-amber-400"
          >
            {saved ? 'Saved!' : 'Save Stats'}
          </button>
          <Link
            to={`/matches/${matchId}`}
            className="rounded-lg border border-gray-600 px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
          >
            Back to Match
          </Link>
        </div>
      </div>

      {playing11.length === 0 ? (
        <p className="text-gray-400">
          Select a playing 11 first.{' '}
          <Link to={`/matches/${matchId}/playing11`} className="text-cricket-gold">
            Select Playing 11
          </Link>
        </p>
      ) : (
        <>
          <div className="mb-3 inline-flex rounded-lg border border-cricket-green/50 bg-black/40 p-1 text-sm">
            <button
              type="button"
              onClick={() => setActiveTab('batting')}
              className={`rounded-md px-3 py-1.5 ${
                activeTab === 'batting'
                  ? 'bg-cricket-gold text-black'
                  : 'text-gray-300 hover:bg-cricket-green/20'
              }`}
            >
              Batting
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bowling')}
              className={`rounded-md px-3 py-1.5 ${
                activeTab === 'bowling'
                  ? 'bg-cricket-gold text-black'
                  : 'text-gray-300 hover:bg-cricket-green/20'
              }`}
            >
              Bowling
            </button>
          </div>
          {error && (
            <p className="mb-3 rounded-lg bg-red-500/20 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          {activeTab === 'batting' && (
            <div className="rounded-xl border border-cricket-green/40 bg-[#0a180a]/60 overflow-hidden">
              <h2 className="border-b border-cricket-green/40 bg-cricket-green/10 px-4 py-2 text-sm font-medium text-cricket-gold">
                Batting
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-cricket-green/30 text-gray-400">
                      <th className="px-4 py-2 font-medium">Player</th>
                      <th className="px-4 py-2 font-medium">Runs</th>
                      <th className="px-4 py-2 font-medium">Balls</th>
                      <th className="px-4 py-2 font-medium">4s</th>
                      <th className="px-4 py-2 font-medium">6s</th>
                      <th className="px-4 py-2 font-medium">Out</th>
                      <th className="px-4 py-2 font-medium">Batting Pos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {playing11.map((p) => {
                      const b = battingStats[p.id] || {}
                      return (
                        <tr key={p.id} className="border-b border-cricket-green/20">
                          <td className="px-4 py-2 text-white">{p.name}</td>
                          <td className="px-4 py-2">
                            <input
                              type="number"
                              min={0}
                              value={b.runs ?? ''}
                              onChange={(e) =>
                                setBat(
                                  p.id,
                                  'runs',
                                  e.target.value ? parseInt(e.target.value, 10) : null
                                )
                              }
                              className="w-16 rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-white"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="number"
                              min={0}
                              value={b.balls_faced ?? ''}
                              onChange={(e) =>
                                setBat(
                                  p.id,
                                  'balls_faced',
                                  e.target.value ? parseInt(e.target.value, 10) : null
                                )
                              }
                              className="w-16 rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-white"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="number"
                              min={0}
                              value={b.fours ?? ''}
                              onChange={(e) =>
                                setBat(
                                  p.id,
                                  'fours',
                                  e.target.value ? parseInt(e.target.value, 10) : null
                                )
                              }
                              className="w-12 rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-white"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="number"
                              min={0}
                              value={b.sixes ?? ''}
                              onChange={(e) =>
                                setBat(
                                  p.id,
                                  'sixes',
                                  e.target.value ? parseInt(e.target.value, 10) : null
                                )
                              }
                              className="w-12 rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-white"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <label className="flex items-center gap-1">
                              <input
                                type="checkbox"
                                checked={(battingStats[p.id]?.is_out ?? 1) === 1}
                                onChange={(e) =>
                                  setBat(p.id, 'is_out', e.target.checked ? 1 : 0)
                                }
                                className="rounded border-cricket-green text-cricket-gold"
                              />
                              <span className="text-xs">Out</span>
                            </label>
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="number"
                              min={1}
                              max={11}
                              value={
                                b.batting_position ??
                                playing11.findIndex((x) => x.id === p.id) + 1
                              }
                              onChange={(e) =>
                                setBat(
                                  p.id,
                                  'batting_position',
                                  e.target.value ? parseInt(e.target.value, 10) : null
                                )
                              }
                              className="w-14 rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-white"
                            />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'bowling' && (
            <div className="rounded-xl border border-cricket-green/40 bg-[#0a180a]/60 overflow-hidden">
              <h2 className="border-b border-cricket-green/40 bg-cricket-green/10 px-4 py-2 text-sm font-medium text-cricket-gold">
                Bowling
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-cricket-green/30 text-gray-400">
                      <th className="px-4 py-2 font-medium">Player</th>
                      <th className="px-4 py-2 font-medium">Overs</th>
                      <th className="px-4 py-2 font-medium">Wickets</th>
                      <th className="px-4 py-2 font-medium">Runs</th>
                    </tr>
                  </thead>
                  <tbody>
                    {playing11
                      .filter(
                        (p) => p.role === 'Bowler' || p.role === 'AllRounder'
                      )
                      .map((p) => {
                        const bw = bowlingStats[p.id] || {}
                        return (
                          <tr
                            key={p.id}
                            className="border-b border-cricket-green/20"
                          >
                            <td className="px-4 py-2 text-white">{p.name}</td>
                            <td className="px-4 py-2">
                              <input
                                type="number"
                                min={0}
                                step={0.1}
                                value={bw.overs ?? ''}
                                onChange={(e) =>
                                  setBowl(
                                    p.id,
                                    'overs',
                                    e.target.value
                                      ? parseFloat(e.target.value)
                                      : null
                                  )
                                }
                                className="w-16 rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-white"
                              />
                            </td>
                            <td className="px-4 py-2">
                              <input
                                type="number"
                                min={0}
                                value={bw.wickets ?? ''}
                                onChange={(e) =>
                                  setBowl(
                                    p.id,
                                    'wickets',
                                    e.target.value
                                      ? parseInt(e.target.value, 10)
                                      : null
                                  )
                                }
                                className="w-16 rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-white"
                              />
                            </td>
                            <td className="px-4 py-2">
                              <input
                                type="number"
                                min={0}
                                value={bw.runs_given ?? ''}
                                onChange={(e) =>
                                  setBowl(
                                    p.id,
                                    'runs_given',
                                    e.target.value
                                      ? parseInt(e.target.value, 10)
                                      : null
                                  )
                                }
                                className="w-16 rounded border border-cricket-green/40 bg-black/40 px-2 py-1 text-white"
                              />
                            </td>
                          </tr>
                        )
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
