import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { runSelect, runWrite } from '../db/database'
import PlayerModal from '../components/PlayerModal'

export default function SquadPage() {
  const [players, setPlayers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingPlayer, setEditingPlayer] = useState(null)

  const loadPlayers = useCallback(async () => {
    setLoading(true)
    try {
      const rows = await runSelect('SELECT * FROM Players ORDER BY name')
      setPlayers(rows)
    } catch (e) {
      console.error(e)
      setPlayers([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPlayers()
  }, [loadPlayers])

  async function handleAdd(data) {
    await runWrite(
      'INSERT INTO Players (name, role, batting_style, bowling_style, jersey_number) VALUES (?, ?, ?, ?, ?)',
      [data.name, data.role, data.batting_style, data.bowling_style, data.jersey_number]
    )
    loadPlayers()
  }

  async function handleEdit(data) {
    if (!editingPlayer?.id) return
    await runWrite(
      'UPDATE Players SET name = ?, role = ?, batting_style = ?, bowling_style = ?, jersey_number = ? WHERE id = ?',
      [data.name, data.role, data.batting_style, data.bowling_style, data.jersey_number, editingPlayer.id]
    )
    setEditingPlayer(null)
    loadPlayers()
  }

  async function handleDelete(id) {
    if (!window.confirm('Remove this player from the squad?')) return
    await runWrite('DELETE FROM Players WHERE id = ?', [id])
    loadPlayers()
  }

  function openEdit(player) {
    setEditingPlayer(player)
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditingPlayer(null)
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-cricket-gold">Squad</h1>
        <button
          type="button"
          onClick={() => {
            setEditingPlayer(null)
            setModalOpen(true)
          }}
          className="rounded-lg bg-cricket-gold px-4 py-2 text-sm font-semibold text-black hover:bg-amber-400"
        >
          Add Player
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-cricket-green/40 bg-[#0a180a]/60">
        {loading ? (
          <div className="py-12 text-center text-gray-400">Loading…</div>
        ) : players.length === 0 ? (
          <div className="py-12 text-center text-gray-400">
            No players yet. Add your first player.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-cricket-green/40 bg-cricket-green/10">
                <th className="px-4 py-3 font-medium text-cricket-gold">Name</th>
                <th className="px-4 py-3 font-medium text-cricket-gold">Role</th>
                <th className="px-4 py-3 font-medium text-cricket-gold">
                  Batting Style
                </th>
                <th className="px-4 py-3 font-medium text-cricket-gold">
                  Bowling Style
                </th>
                <th className="px-4 py-3 font-medium text-cricket-gold">
                  Jersey No
                </th>
                <th className="w-28 px-4 py-3 font-medium text-cricket-gold">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {players.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-cricket-green/20 hover:bg-cricket-green/5"
                >
                  <td className="px-4 py-3 text-white">
                    <Link
                      to={`/players/${p.id}`}
                      className="text-cricket-gold hover:underline"
                    >
                      {p.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-300">{p.role ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-300">
                    {p.batting_style ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-300">
                    {p.bowling_style ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-300">
                    {p.jersey_number != null ? p.jersey_number : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="rounded border border-cricket-green/60 px-2 py-1 text-xs text-cricket-gold hover:bg-cricket-green/20"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        className="rounded border border-red-500/60 px-2 py-1 text-xs text-red-400 hover:bg-red-500/20"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <PlayerModal
        open={modalOpen}
        onClose={closeModal}
        onSubmit={editingPlayer ? handleEdit : handleAdd}
        initialPlayer={editingPlayer}
      />
    </div>
  )
}
