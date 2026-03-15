const MAX_POINTS_PER_MATCH = 300

export function calculateBattingPoints({
  runs = 0,
  ballsFaced = 0,
  fours = 0,
  sixes = 0,
  isOut = true,
}) {
  let pts = 0

  pts += runs
  pts += fours * 1
  pts += sixes * 2

  if (runs >= 100) {
    pts += 16
  } else if (runs >= 50) {
    pts += 8
  }

  if (isOut && runs === 0) {
    pts -= 2
  }

  if (ballsFaced >= 10) {
    const sr = (runs * 100) / ballsFaced
    if (sr > 170) pts += 6
    else if (sr > 150) pts += 4
    else if (sr > 130) pts += 2
    else if (sr < 50) pts -= 6
    else if (sr < 60) pts -= 4
    else if (sr < 70) pts -= 2
  }

  return pts
}

export function calculateBowlingPoints({
  wickets = 0,
  overs = 0,
  runsGiven = 0,
}) {
  let pts = 0

  pts += wickets * 25

  if (wickets >= 5) pts += 16
  else if (wickets >= 4) pts += 8
  else if (wickets >= 3) pts += 4

  if (overs >= 2) {
    const er = overs > 0 ? runsGiven / overs : 0
    if (er < 5) pts += 6
    else if (er < 6) pts += 4
    else if (er < 7) pts += 2
    else if (er > 10) pts -= 6
    else if (er > 9) pts -= 4
    else if (er > 8) pts -= 2
  }

  return pts
}

export function calculateFantasyPointsForMatch({ batting, bowling }) {
  const batPts = batting
    ? calculateBattingPoints({
        runs: batting.runs,
        ballsFaced: batting.balls_faced,
        fours: batting.fours,
        sixes: batting.sixes,
        isOut: batting.is_out !== 0,
      })
    : 0

  const bowlPts = bowling
    ? calculateBowlingPoints({
        wickets: bowling.wickets,
        overs: bowling.overs,
        runsGiven: bowling.runs_given,
      })
    : 0

  return batPts + bowlPts
}

export function calculateMeter(averagePoints) {
  if (!Number.isFinite(averagePoints) || averagePoints <= 0) return 0
  const raw = (averagePoints / MAX_POINTS_PER_MATCH) * 100
  const clamped = Math.min(100, Math.max(0, raw))
  return clamped
}

export function getMeterColor(percent) {
  if (percent >= 67) return 'bg-green-500'
  if (percent >= 34) return 'bg-orange-400'
  return 'bg-red-500'
}

