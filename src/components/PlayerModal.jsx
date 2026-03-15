import { useEffect, useState } from 'react'

const ROLES = ['Batsman', 'Bowler', 'AllRounder', 'WicketKeeper']
const BATTING_STYLES = ['Right', 'Left']
const BOWLING_STYLES = ['Fast', 'Medium', 'Spin', 'None']

export default function PlayerModal({ open, onClose, onSubmit, initialPlayer }) {
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [battingStyle, setBattingStyle] = useState('')
  const [bowlingStyle, setBowlingStyle] = useState('')
  const [jerseyNumber, setJerseyNumber] = useState('')

  const isEdit = !!initialPlayer?.id

  useEffect(() => {
    if (open) {
      if (initialPlayer) {
        setName(initialPlayer.name ?? '')
        setRole(initialPlayer.role ?? '')
        setBattingStyle(initialPlayer.batting_style ?? '')
        setBowlingStyle(initialPlayer.bowling_style ?? '')
        setJerseyNumber(initialPlayer.jersey_number != null ? String(initialPlayer.jersey_number) : '')
      } else {
        setName('')
        setRole('')
        setBattingStyle('')
        setBowlingStyle('')
        setJerseyNumber('')
      }
    }
  }, [open, initialPlayer])

  function handleSubmit(e) {
    e.preventDefault()
    onSubmit({
      name: name.trim(),
      role: role || null,
      batting_style: battingStyle || null,
      bowling_style: bowlingStyle || null,
      jersey_number: jerseyNumber === '' ? null : parseInt(jerseyNumber, 10),
    })
    onClose()
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-modal-title"
    >
      <div
        className="w-full max-w-md rounded-xl border border-cricket-green/50 bg-[#0f1f0f] p-6 shadow-xl shadow-black/50"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="player-modal-title"
          className="mb-4 text-lg font-semibold text-cricket-gold"
        >
          {isEdit ? 'Edit Player' : 'Add Player'}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="mb-1 block text-sm text-gray-300">Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-lg border border-cricket-green/40 bg-black/40 px-3 py-2 text-white placeholder-gray-500 focus:border-cricket-gold focus:outline-none focus:ring-1 focus:ring-cricket-gold"
              placeholder="Player name"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-gray-300">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-lg border border-cricket-green/40 bg-black/40 px-3 py-2 text-white focus:border-cricket-gold focus:outline-none focus:ring-1 focus:ring-cricket-gold"
            >
              <option value="">Select role</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm text-gray-300">
              Batting Style
            </label>
            <select
              value={battingStyle}
              onChange={(e) => setBattingStyle(e.target.value)}
              className="w-full rounded-lg border border-cricket-green/40 bg-black/40 px-3 py-2 text-white focus:border-cricket-gold focus:outline-none focus:ring-1 focus:ring-cricket-gold"
            >
              <option value="">Select</option>
              {BATTING_STYLES.map((s) => (
                <option key={s} value={s}>
                  {s} hand
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm text-gray-300">
              Bowling Style
            </label>
            <select
              value={bowlingStyle}
              onChange={(e) => setBowlingStyle(e.target.value)}
              className="w-full rounded-lg border border-cricket-green/40 bg-black/40 px-3 py-2 text-white focus:border-cricket-gold focus:outline-none focus:ring-1 focus:ring-cricket-gold"
            >
              <option value="">Select</option>
              {BOWLING_STYLES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm text-gray-300">
              Jersey Number
            </label>
            <input
              type="number"
              min={0}
              value={jerseyNumber}
              onChange={(e) => setJerseyNumber(e.target.value)}
              className="w-full rounded-lg border border-cricket-green/40 bg-black/40 px-3 py-2 text-white placeholder-gray-500 focus:border-cricket-gold focus:outline-none focus:ring-1 focus:ring-cricket-gold"
              placeholder="e.g. 7"
            />
          </div>
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-600 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-cricket-gold px-4 py-2 text-sm font-semibold text-black hover:bg-amber-400"
            >
              {isEdit ? 'Save' : 'Add Player'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
