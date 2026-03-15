import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { runSelect, runWrite } from '../db/database'

export default function Playing11Page() {
  const { matchId } = useParams()
  const navigate = useNavigate()
  const [match, setMatch] = useState(null)
  const [players, setPlayers] = useState([])
  const [selected, setSelected] = useState([])
  const [battingOrder, setBattingOrder] = useState({})
  const [loading, setLoading] = useState(true)
  const [careerStats, setCareerStats] = useState({})

  const loadData = useCallback(async () => {
    if (!matchId) return
    setLoading(true)
    try {
      const [matchRow] = await runSelect(
        'SELECT * FROM Matches WHERE id = ?',
        [matchId]
      )
      setMatch(matchRow || null)
      const allPlayers = await runSelect('SELECT * FROM Players ORDER BY name')
      setPlayers(allPlayers)
      const existing = await runSelect(
        'SELECT * FROM Playing11 WHERE match_id = ? ORDER BY batting_position',
        [matchId]
      )
      setSelected(existing.map((r) => r.player_id))
      const order = {}
      existing.forEach((r) => {
        order[r.player_id] = r.batting_position
      })
      setBattingOrder(order)

      const battingAgg = await runSelect(
        `SELECT player_id,
                SUM(runs) AS total_runs,
                SUM(CASE WHEN is_out = 1 THEN 1 ELSE 0 END) AS dismissals
         FROM BattingStats
         GROUP BY player_id`
      )
      const bowlingAgg = await runSelect(
        `SELECT player_id,
                SUM(runs_given) AS total_runs_given,
                SUM(wickets) AS total_wickets
         FROM BowlingStats
         GROUP BY player_id`
      )
      const stats = {}
      battingAgg.forEach((r) => {
        const dismissals = r.dismissals || 0
        stats[r.player_id] = {
          ...(stats[r.player_id] || {}),
          battingAvg:
            dismissals > 0 ? (r.total_runs || 0) / dismissals : r.total_runs || 0,
        }
      })
      bowlingAgg.forEach((r) => {
        const wickets = r.total_wickets || 0
        stats[r.player_id] = {
          ...(stats[r.player_id] || {}),
          bowlingAvg:
            wickets > 0 ? (r.total_runs_given || 0) / wickets : null,
        }
      })
      setCareerStats(stats)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [matchId])

  useEffect(() => {
    loadData()
  }, [loadData])

  function togglePlayer(id) {
    setSelected((prev) => {
      if (prev.includes(id)) {
        return prev.filter((p) => p !== id)
      }
      if (prev.length >= 11) {
        return prev
      }
      return [...prev, id]
    })
  }

  function setPosition(playerId, position) {
    setBattingOrder((prev) => ({
      ...prev,
      [playerId]: position === '' ? undefined : parseInt(position, 10),
    }))
  }

  async function handleSave() {
    if (!matchId) return
    try {
      await runWrite('DELETE FROM Playing11 WHERE match_id = ?', [matchId])
      for (let i = 0; i < selected.length; i++) {
        const playerId = selected[i]
        const pos = battingOrder[playerId] != null ? battingOrder[playerId] : i + 1
        await runWrite(
          'INSERT INTO Playing11 (match_id, player_id, batting_position) VALUES (?, ?, ?)',
          [matchId, playerId, pos]
        )
      }
      navigate('/matches')
    } catch (e) {
      console.error(e)
    }
  }

  const recommendedSelection = useMemo(() => {
    if (!players.length) return []
    const byRole = {
      WicketKeeper: [],
      Batsman: [],
      AllRounder: [],
      Bowler: [],
      Other: [],
    }
    players.forEach((p) => {
      const role = p.role || 'Other'
      const stats = careerStats[p.id] || {}
      const record = {
        ...p,
        battingAvg: stats.battingAvg ?? 0,
        bowlingAvg: stats.bowlingAvg,
      }
      if (byRole[role]) byRole[role].push(record)
      else byRole.Other.push(record)
    })

    const sortBat = (arr) =>
      arr.sort((a, b) => (b.battingAvg || 0) - (a.battingAvg || 0))
    const sortBowl = (arr) =>
      arr.sort((a, b) => {
        const avA = a.bowlingAvg ?? Number.POSITIVE_INFINITY
        const avB = b.bowlingAvg ?? Number.POSITIVE_INFINITY
        if (avA !== avB) return avA - avB
        return (b.battingAvg || 0) - (a.battingAvg || 0)
      })

    sortBat(byRole.WicketKeeper)
    sortBat(byRole.Batsman)
    sortBat(byRole.AllRounder)
    sortBowl(byRole.Bowler)

    const result = []

    if (byRole.WicketKeeper.length) {
      result.push(byRole.WicketKeeper[0])
    }

    const addFrom = (arr, count) => {
      for (const p of arr) {
        if (result.length >= 11) break
        if (!result.find((r) => r.id === p.id)) {
          result.push(p)
          if (result.length >= 11) break
        }
      }
    }

    addFrom(byRole.Batsman, 4)
    addFrom(byRole.AllRounder, 2)
    addFrom(byRole.Bowler, 4)
    addFrom(byRole.Batsman, 5)
    addFrom(byRole.AllRounder, 3)
    addFrom(byRole.Bowler, 5)
    addFrom(byRole.Other, 3)

    return result.slice(0, 11).map((p) => p.id)
  }, [players, careerStats])

  function applyRecommendation() {
    setSelected(recommendedSelection)
    const order = {}
    recommendedSelection.forEach((id, idx) => {
      order[id] = idx + 1
    })
    setBattingOrder(order)
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-6 text-gray-400">
        Loading…
      </div>
    )
  }
  if (!match) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-6 text-gray-400">
        Match not found.
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-cricket-gold">
            Playing 11 — {match.opposition}
          </h1>
          <p className="mt-1 text-sm text-gray-400">
            {match.format} • {match.match_date} • {match.venue || '—'}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={applyRecommendation}
            className="rounded-lg border border-cricket-gold px-4 py-2 text-sm font-semibold text-cricket-gold hover:bg-cricket-gold/10"
          >
            Recommended XI
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-lg bg-cricket-gold px-4 py-2 text-sm font-semibold text-black hover:bg-amber-400"
          >
            Save Playing 11
          </button>
          <button
            type="button"
            onClick={() => navigate('/matches')}
            className="rounded-lg border border-gray-600 px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
          >
            Back to Matches
          </button>
        </div>
      </div>

      <p className="mb-4 text-sm text-gray-300">
        Tap up to 11 players. Gold cards are selected. Assign batting positions
        (1–11) for the selected XI.
      </p>

      <div className="rounded-xl border border-cricket-green/40 bg-[#0a180a]/60 p-4">
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {players.map((p) => {
            const isSelected = selected.includes(p.id)
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => togglePlayer(p.id)}
                className={`flex flex-col items-start rounded-lg border px-3 py-3 text-left transition-colors ${
                  isSelected
                    ? 'border-cricket-gold bg-cricket-gold/10'
                    : 'border-cricket-green/30 bg-black/20 hover:border-cricket-green/70'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {p.name}
                    </div>
                    <div className="mt-0.5 text-xs text-gray-400">
                      {p.role || 'Squad'}
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-cricket-gold">
                    #{p.jersey_number ?? '—'}
                  </div>
                </div>
                {isSelected && (
                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-xs text-gray-400">Batting pos</span>
                    <input
                      type="number"
                      min={1}
                      max={11}
                      value={battingOrder[p.id] ?? ''}
                      onChange={(e) => setPosition(p.id, e.target.value)}
                      placeholder="#"
                      className="w-12 rounded border border-cricket-green/40 bg-black/40 px-1 py-0.5 text-center text-xs text-white"
                    />
                  </div>
                )}
              </button>
            )
          })}
        </div>
        {selected.length > 11 && (
          <p className="mt-3 text-sm text-amber-400">
            You have selected {selected.length} players. Please choose 11.
          </p>
        )}
      </div>
    </div>
  )
}
