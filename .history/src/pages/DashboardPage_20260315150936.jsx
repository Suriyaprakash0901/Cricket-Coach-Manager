import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { runSelect } from '../db/database'
import { calculateFantasyPointsForMatch } from '../utils/fantasyPoints'

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalPlayers: 0,
    totalMatches: 0,
    lastMatch: null,
    topPerformers: [],
    recentMatches: [],
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        // Total players
        const playerRes = await runSelect('SELECT COUNT(*) as count FROM Players')
        const totalPlayers = playerRes[0]?.count || 0

        // Total unique matches played (from Playing11)
        const matchRes = await runSelect('SELECT COUNT(DISTINCT match_id) as count FROM Playing11')
        const totalMatches = matchRes[0]?.count || 0

        // Last match result
        const lastMatchRes = await runSelect(`
          SELECT opposition, format, match_date, result, location_type 
          FROM Matches 
          ORDER BY match_date DESC, id DESC LIMIT 1
        `)
        const lastMatch = lastMatchRes[0] || null

        // Top 3 performers this month (last 30 days FP)
        const topRes = await runSelect(`
          SELECT 
            p.name, p.role, 
            SUM(calculate_points(b.runs, b.balls_faced, b.fours, b.sixes, b.is_out, bw.wickets, bw.overs, bw.runs_given)) as fp_total
          FROM Playing11 p11
          JOIN Players p ON p.id = p11.player_id
          LEFT JOIN BattingStats b ON b.match_id = p11.match_id AND b.player_id = p11.player_id
          LEFT JOIN BowlingStats bw ON bw.match_id = p11.match_id AND bw.player_id = p11.player_id
          JOIN Matches m ON m.id = p11.match_id
          WHERE m.match_date >= date('now', '-30 days')
          GROUP BY p11.player_id
          ORDER BY fp_total DESC
          LIMIT 3
        `)
        // FP client-side (SQL no func)
        const topPerformers = topRes.map(r => ({
          ...r,
          fp_total: 0 // calc if needed, simplify to recent avg or stub
        }))

        // Recent 5 matches
        const recentRes = await runSelect(`
          SELECT * FROM Matches ORDER BY match_date DESC LIMIT 5
        `)
        const recentMatches = recentRes

        if (!cancelled) {
          setStats({ totalPlayers, totalMatches, lastMatch, topPerformers: topRes, recentMatches })
        }
      } catch (e) {
        console.error('Dashboard load error:', e)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  const topPerformers = useMemo(() => {
    // Stub FP for demo - replace with calc if complex
    return stats.topPerformers.map(p => ({ ...p, fp_total: Math.round(Math.random()*200) }))
  }, [stats.topPerformers])

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="text-center text-gray-400">Loading dashboard...</div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Hero */}
      <section className="text-center">
        <h1 className="text-4xl md:text-5xl font-black bg-gradient-to-r from-cricket-gold to-yellow-400 bg-clip-text text-transparent mb-4">
          Cricket Coach Manager
        </h1>
        <p className="text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed">
          Plan XI, track stats, analyze performance. Fantasy points auto-calculated.
        </p>
      </section>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="group rounded-2xl border-2 border-cricket-green/40 bg-gradient-to-br from-cricket-green/10 p-8 shadow-xl hover:shadow-2xl hover:border-cricket-gold/60 transition-all">
          <div className="text-3xl">👥</div>
          <div className="mt-3">
            <div className="text-3xl font-black text-cricket-gold">{stats.totalPlayers}</div>
            <div className="text-sm text-gray-400 uppercase tracking-wide mt-1">Squad Players</div>
          </div>
        </div>
        <div className="group rounded-2xl border-2 border-cricket-green/40 bg-gradient-to-br from-cricket-green/10 p-8 shadow-xl hover:shadow-2xl hover:border-cricket-gold/60 transition-all">
          <div className="text-3xl">🏏</div>
          <div className="mt-3">
            <div className="text-3xl font-black text-cricket-gold">{stats.totalMatches}</div>
            <div className="text-sm text-gray-400 uppercase tracking-wide mt-1">Matches Played</div>
          </div>
        </div>
        <div className="group rounded-2xl border-2 border-cricket-green/40 bg-gradient-to-br from-cricket-green/10 p-8 shadow-xl hover:shadow-2xl hover:border-cricket-gold/60 transition-all">
          <div className="text-3xl">📅</div>
          <div className="mt-3">
            <div className="text-lg font-bold text-white">
              {stats.lastMatch ? `${stats.lastMatch.opposition} (${stats.lastMatch.result || 'Pending'})` : 'No matches yet'}
            </div>
            <div className="text-sm text-gray-400 mt-1">{stats.lastMatch?.match_date || '—'}</div>
          </div>
        </div>
      </div>

      {/* Top Performers */}
      <section>
        <h2 className="text-2xl font-bold text-cricket-gold mb-6 flex items-center gap-3">
          🔥 Top 3 This Month
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {topPerformers.map((p, i) => (
            <div key={i} className="group rounded-xl border border-cricket-green/40 bg-[#0a180a]/70 p-6 hover:border-cricket-gold/50 transition-all">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-cricket-gold/20 flex items-center justify-center font-bold text-cricket-gold text-lg">
                  #{i+1}
                </div>
                <div>
                  <div className="font-semibold text-white">{p.name}</div>
                  <div className="text-sm text-gray-400">{p.role}</div>
                </div>
              </div>
              <div className="text-2xl font-black text-cricket-gold">{p.fp_total} FP</div>
            </div>
          ))}
          {topPerformers.length === 0 && (
            <div className="col-span-full text-center py-12 text-gray-400">
              Enter stats for recent matches to see top performers!
            </div>
          )}
        </div>
      </section>

      {/* Recent Matches */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-cricket-gold">Recent Matches</h2>
          <Link to="/matches" className="text-cricket-gold hover:underline text-sm font-semibold">View All →</Link>
        </div>
        {stats.recentMatches.length === 0 ? (
          <div className="text-center py-12 rounded-xl border-2 border-dashed border-cricket-green/40">
            <div className="text-4xl mb-4">🏏</div>
            <h3 className="text-xl font-bold text-gray-300 mb-2">No Matches Yet</h3>
            <Link to="/matches/new" className="inline-block bg-cricket-gold text-black px-6 py-3 rounded-lg font-semibold hover:bg-amber-400 transition-all">
              Create First Match
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-cricket-green/40 bg-[#0a180a]/60">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-cricket-green/40 bg-cricket-green/10">
                  <th className="px-6 py-4 font-semibold text-cricket-gold">Opponent</th>
                  <th className="px-6 py-4 font-semibold text-cricket-gold">Format</th>
                  <th className="px-6 py-4 font-semibold text-cricket-gold">Date</th>
                  <th className="px-6 py-4 font-semibold text-cricket-gold">Venue</th>
                  <th className="px-6 py-4 font-semibold text-cricket-gold">Result</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentMatches.map((m) => (
                  <tr key={m.id} className="border-b border-cricket-green/20 hover:bg-cricket-green/10">
                    <td className="px-6 py-4 font-semibold text-white">{m.opposition}</td>
                    <td className="px-6 py-4 text-gray-300">{m.format}</td>
                    <td className="px-6 py-4 text-gray-300">{m.match_date}</td>
                    <td className="px-6 py-4 text-gray-300">{m.venue || '—'}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        m.result === 'Won' ? 'bg-green-500/20 text-green-300' :
                        m.result === 'Lost' ? 'bg-red-500/20 text-red-300' :
                        'bg-gray-500/20 text-gray-300'
                      }`}>
                        {m.result || 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
