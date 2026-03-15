import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { runWrite, runSelect } from '../db/database'

const FORMATS = ['T20', 'ODI', 'Test']
const RESULTS = ['Won', 'Lost', 'Draw', 'No Result']

export default function MatchCreationPage() {
  const navigate = useNavigate()
  const [opposition, setOpposition] = useState('')
  const [format, setFormat] = useState('T20')
  const [matchDate, setMatchDate] = useState('')
  const [venue, setVenue] = useState('')
  const [locationType, setLocationType] = useState('Home')
  const [result, setResult] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!opposition.trim()) {
      setError('Opposition name is required.')
      return
    }
    if (!matchDate) {
      setError('Match date is required.')
      return
    }
    setSubmitting(true)
    try {
      await runWrite(
        `INSERT INTO Matches (opposition, format, match_date, venue, location_type, result)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [opposition.trim(), format, matchDate, venue.trim() || null, locationType, result || null]
      )
      const rows = await runSelect('SELECT id FROM Matches ORDER BY id DESC LIMIT 1')
      const matchId = rows[0]?.id
      if (matchId) navigate(`/matches/${matchId}/playing11`)
      else navigate('/matches')
    } catch (err) {
      console.error(err)
      setError('Failed to save match.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-6">
      <h1 className="mb-6 text-xl font-semibold text-cricket-gold">
        New Match
      </h1>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-cricket-green/40 bg-[#0a180a]/60 p-6"
      >
        {error && (
          <p className="mb-4 rounded-lg bg-red-500/20 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm text-gray-300">
              Opposition Name *
            </label>
            <input
              type="text"
              value={opposition}
              onChange={(e) => setOpposition(e.target.value)}
              required
              className="w-full rounded-lg border border-cricket-green/40 bg-black/40 px-3 py-2 text-white placeholder-gray-500 focus:border-cricket-gold focus:outline-none focus:ring-1 focus:ring-cricket-gold"
              placeholder="e.g. Australia"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-300">Format *</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full rounded-lg border border-cricket-green/40 bg-black/40 px-3 py-2 text-white focus:border-cricket-gold focus:outline-none focus:ring-1 focus:ring-cricket-gold"
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-300">
              Match Date *
            </label>
            <input
              type="date"
              value={matchDate}
              onChange={(e) => setMatchDate(e.target.value)}
              required
              className="w-full rounded-lg border border-cricket-green/40 bg-black/40 px-3 py-2 text-white focus:border-cricket-gold focus:outline-none focus:ring-1 focus:ring-cricket-gold"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-300">Venue</label>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full rounded-lg border border-cricket-green/40 bg-black/40 px-3 py-2 text-white placeholder-gray-500 focus:border-cricket-gold focus:outline-none focus:ring-1 focus:ring-cricket-gold"
              placeholder="e.g. Lord's"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Location Type
            </label>
            <div className="flex gap-4">
              {['Home', 'Away'].map((opt) => (
                <label key={opt} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="locationType"
                    value={opt}
                    checked={locationType === opt}
                    onChange={() => setLocationType(opt)}
                    className="border-cricket-green text-cricket-gold focus:ring-cricket-gold"
                  />
                  <span className="text-white">{opt}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-300">Result</label>
            <select
              value={result}
              onChange={(e) => setResult(e.target.value)}
              className="w-full rounded-lg border border-cricket-green/40 bg-black/40 px-3 py-2 text-white focus:border-cricket-gold focus:outline-none focus:ring-1 focus:ring-cricket-gold"
            >
              <option value="">—</option>
              {RESULTS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-cricket-gold px-4 py-2 text-sm font-semibold text-black hover:bg-amber-400 disabled:opacity-60"
          >
            {submitting ? 'Saving…' : 'Save & Select Playing 11'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/matches')}
            className="rounded-lg border border-gray-600 px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
