import { REAR_AXLE } from './car.mjs'

// A drive is a list of moves. `route` compiles it to keyframe tracks, with times as a percentage of the loop.
const EASE = {
  arrive: 'cubic-bezier(.2,.6,.3,1)',
  leave: 'cubic-bezier(.6,0,.9,.6)',
  dart: 'cubic-bezier(.5,0,.3,1)',
  slide: 'cubic-bezier(.15,.6,.4,1)',
}

// Smoke is placed in car units from the middle of the car, `along` the way of the move and `after` some seconds.
const BURNOUT = [[10, 19, 0], [38, 25, 0.15], [-12, 17, 0.3]]
  .map(([behind, radius, after]) => ({ offset: -(REAR_AXLE + behind), radius, after, along: 0 }))
const SKID = [
  [-150, 24, 0.02, 0.05], [-90, 30, 0.08, 0.22], [-130, 34, 0.16, 0.4], [-60, 36, 0.25, 0.56], [-100, 40, 0.35, 0.7],
  [-20, 38, 0.46, 0.8], [-70, 42, 0.58, 0.89], [20, 36, 0.72, 0.95], [-40, 34, 0.88, 0.98],
]
  .map(([offset, radius, after, along]) => ({ offset, radius, after, along }))

export const wait = seconds => ({ seconds })
export const roll = (to, seconds) => ({ seconds, to })
export const arrive = (to, seconds) => ({ seconds, to, ease: EASE.arrive })
export const flash = seconds => ({ seconds, lamp: [[0.1, 1], [0.25, 0.15], [0.4, 1], [0.6, 1], [0.75, 0.15], [0.9, 1]] })
/** Sets off abruptly and stops again: away from the nose, this is a sudden reverse. */
export const dart = (to, seconds) => ({ seconds, to, ease: EASE.dart, tilt: [[0, 0], [0.25, 1.5], [0.7, -1.2], [1, 0]] })
/** Spins the wheels on the spot, then shoots off. */
export const launch = (to, seconds) => [
  { seconds: 0.5, spin: 720, smoke: BURNOUT, tilt: [[0, 0], [1, -1.6]] },
  { seconds, to, ease: EASE.leave, tilt: [[0.3, -1.6], [0.8, 0]] },
]
/** Slides on with locked wheels while the car turns to face the other way. */
export const drift = (to, seconds) => ({
  seconds, to, ease: EASE.slide, slides: true, smoke: SKID,
  // Seen head-on, a car is still about 0.4 times as wide as it is long.
  turn: [[0, 1], [0.22, 0.78], [0.45, 0.42], [0.46, -0.42], [0.8, -1], [1, -1]],
  tilt: [[0, 0], [0.3, 1.6], [0.8, -1], [1, 0]],
})

const round = value => +value.toFixed(2)

const toLegs = (start, face, moves) =>
  moves.flat().reduce((legs, move) => {
    const last = legs.at(-1) ?? { to: start, face, end: 0 }
    return [...legs, { ...move, from: last.to, to: move.to ?? last.to, face: last.turn ? -last.face : last.face, begin: last.end, end: last.end + move.seconds }]
  }, [])

const isReverse = ({ from, to, face, slides }) => !slides && (to - from) * face < 0

/** Degrees the wheels turn in one leg: they roll without slipping, backwards in reverse, and lock in a slide. */
const wheelTurn = ({ from, to, face, slides, spin = 0 }, radius) =>
  (slides ? 0 : (((to - from) * face) / radius) * (180 / Math.PI)) + spin

/** `start` is the first x of the middle of the car, `face` 1 for nose right or -1, `rest` its x without animation. */
export const route = ({ start, face = 1, scale, rest, wheelRadius, moves }) => {
  const legs = toLegs(start, face, moves)
  const last = legs.at(-1)
  const at = time => round((time / last.end) * 100)
  const track = (key, value = v => v) =>
    legs.flatMap(leg => (leg[key] ?? []).map(([share, v]) => ({ at: at(leg.begin + share * leg.seconds), value: value(v, leg) })))
  const angles = legs.reduce((sums, leg) => [...sums, sums.at(-1) + wheelTurn(leg, wheelRadius * scale)], [0])
  return {
    seconds: round(last.end),
    scale,
    face,
    rest,
    stops: [...legs.map(({ begin, from, ease }) => ({ at: at(begin), x: from, ease })), { at: 100, x: last.to }]
      .map((stop, i) => ({ ...stop, angle: Math.round(angles[i]) })),
    faces: [{ at: 0, value: face }, ...track('turn', (v, leg) => round(v * leg.face)), { at: 100, value: last.turn ? -last.face : last.face }],
    tilts: track('tilt'),
    lamps: track('lamp'),
    reverses: legs.filter(isReverse).map(({ begin, end }) => ({ from: at(begin), to: at(end) })),
    smoke: legs.flatMap(({ smoke = [], begin, from, to, face: nose }) =>
      smoke.map(({ after, along, offset, radius }) => ({ time: round(begin + after), x: round(from + (to - from) * along), side: Math.sign(to - from) || nose, offset, radius }))),
  }
}
