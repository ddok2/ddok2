import { car, WHEEL_RADIUS } from './car.mjs'
import { arrive, dart, drift, flash, launch, roll, route, wait } from './moves.mjs'

/** Stops, reverses all of a sudden, launches, drifts round and leaves the way it came. */
export const HEADER_DRIVE = route({
  start: -110, rest: 420, scale: 0.36, wheelRadius: WHEEL_RADIUS,
  moves: [arrive(440, 3.4), flash(1.8), dart(190, 1), wait(0.7), launch(500, 1), drift(690, 1.4), wait(1), launch(-110, 1.3), wait(1.8)],
})

// In the cards the car is small, so that it does not distract from the text.
const CARD_SCALE = 0.12
const OUTSIDE = 35
const small = options => route({ scale: CARD_SCALE, wheelRadius: WHEEL_RADIUS, ...options })

/** Launches off the stats card and comes back in reverse. */
export const STATS_DRIVE = small({
  start: -OUTSIDE, rest: 420,
  moves: [arrive(420, 3.5), flash(1.8), launch(840 + OUTSIDE, 1.2), wait(1.5), arrive(520, 3), wait(1), roll(-OUTSIDE, 3), wait(1)],
})

/** Comes from the right on the WakaTime card, reverses all of a sudden and launches off to the left. */
export const WEEK_DRIVE = small({
  start: 840 + OUTSIDE, face: -1, rest: 420,
  moves: [wait(2), arrive(300, 3.5), flash(1.6), dart(450, 0.9), wait(0.8), launch(-OUTSIDE, 1.2), wait(5)],
})

/** Back and forth on the language bar, which runs from x = 24 to 814, with a drift at both ends. */
export const BAR_DRIVE = small({
  start: 54, rest: 420,
  moves: [
    wait(1), flash(1.6), launch(620, 1.6), drift(782, 1.3), wait(2),
    arrive(400, 3), wait(0.8), dart(540, 0.9), wait(0.8), launch(210, 1.1), drift(54, 1.3), wait(1.5),
  ],
})

// What the car does in each card of a tour. `x` maps a share of the way through the card to a position.
const TRICKS = [
  x => [arrive(x(0.5), 2), flash(1.6), launch(x(1), 1)],
  x => [arrive(x(0.65), 2), wait(0.5), dart(x(0.3), 0.9), wait(0.5), launch(x(1), 1.1)],
  x => [roll(x(0.4), 1.4), drift(x(0.65), 1.3), wait(0.7), roll(x(1), 1.7)],
  // The trick before leaves the card in reverse, so the car also enters this one in reverse.
  x => [roll(x(0.35), 1.4), drift(x(0.6), 1.3), flash(1.2), launch(x(1), 1)],
]
const ENTERS_IN_REVERSE = 3

/** One car tours a set of cards: the first row to the right, the next row to the left, and so on. */
export const tour = ({ count, columns, width, seconds }) =>
  Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns)
    const direction = row % 2 === 0 ? 1 : -1
    const inRow = Math.min(columns, count - row * columns)
    const turn = row * columns + (direction > 0 ? index % columns : inRow - 1 - (index % columns))
    const trick = turn % TRICKS.length
    const x = share => Math.round(direction > 0 ? share * (width + 2 * OUTSIDE) - OUTSIDE : width + OUTSIDE - share * (width + 2 * OUTSIDE))
    const moves = TRICKS[trick](x).flat()
    const spare = seconds - moves.reduce((sum, move) => sum + move.seconds, 0)
    return small({
      start: x(0), rest: width / 2, face: trick === ENTERS_IN_REVERSE ? -direction : direction,
      moves: [wait(turn * seconds), ...moves, wait(spare + (count - 1 - turn) * seconds)].filter(move => move.seconds > 0),
    })
  })

export const cardRoutes = count => tour({ count, columns: 2, width: 413, seconds: 6.5 })

const keyframes = (name, frames, declare) =>
  `@keyframes ${name}{${frames.map(frame => `${frame.at}%{${declare(frame)}}`).join('')}}`

const puffs = (theme, { smoke, scale }) =>
  smoke.map(({ time, x, side, offset, radius }) =>
    `<g transform="translate(${x} 0) scale(${side * scale} ${scale})"><circle class="puff" fill="${theme.smoke}" cx="${offset}" cy="${-radius}" r="${radius}" style="animation-delay:${time}s"/></g>`).join('')

/** The style and drawing of a car on its route. The road is at y = 0. */
export const drive = (theme, { seconds, scale, face, rest, stops, faces, tilts, lamps, reverses, smoke }) => {
  const loop = (name, timing = 'linear') => `animation:${name} ${seconds}s ${timing} infinite`
  const share = time => +((time / seconds) * 100).toFixed(2)
  const ease = stop => (stop.ease ? `;animation-timing-function:${stop.ease}` : '')
  const lit = [{ at: 0, value: 0 }, ...reverses.flatMap(({ from, to }) => [{ at: from, value: 1 }, { at: to, value: 0 }])]
  return {
    style: `.drive{transform:translateX(${rest}px);${loop('drive')}}${keyframes('drive', stops, stop => `transform:translateX(${stop.x}px)${ease(stop)}`)}` +
      `.wheel{${loop('roll')}}${keyframes('roll', stops, stop => `transform:rotate(${stop.angle}deg)${ease(stop)}`)}` +
      `.face{transform:scaleX(${face});${loop('face')}}${keyframes('face', faces, ({ value }) => `transform:scaleX(${value})`)}` +
      `.shell{transform-origin:85px 138px;${loop('tilt')}}${keyframes('tilt', tilts, ({ value }) => `transform:rotate(${value}deg)`)}` +
      `.lamp{${loop('lamp')}}${keyframes('lamp', lamps, ({ value }) => `opacity:${value}`)}` +
      `.back{opacity:0;${loop('back', 'step-end')}}${keyframes('back', lit, ({ value }) => `opacity:${value}`)}` +
      `.puff{opacity:0;transform-box:fill-box;transform-origin:center;${loop('puff')}}` +
      `@keyframes puff{0%{opacity:0;transform:scale(.3)}${share(0.2)}%{opacity:.6}${share(1.5)}%,100%{opacity:0;transform:translate(-72px,-28px) scale(1.9)}}` +
      '@media(prefers-reduced-motion:reduce){.drive,.wheel,.face,.shell,.lamp,.back,.puff{animation:none}}',
    body: `${puffs(theme, { smoke, scale })}<g class="drive"><g class="face"><g transform="scale(${scale})">${car(theme)}</g></g></g>`,
  }
}
