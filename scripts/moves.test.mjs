import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BAR_DRIVE, cardRoutes, HEADER_DRIVE, STATS_DRIVE, WEEK_DRIVE } from './lib/drive.mjs'
import { drift, flash, launch, roll, route, wait } from './lib/moves.mjs'

const ROUTES = [HEADER_DRIVE, STATS_DRIVE, WEEK_DRIVE, BAR_DRIVE, ...[1, 2, 3, 5, 6].flatMap(cardRoutes)]
const LAP = 2 * Math.PI * 10
const make = (moves, options) => route({ start: 0, rest: 0, scale: 1, wheelRadius: 10, moves, ...options })
const angles = (...args) => make(...args).stops.map(stop => stop.angle)

test('every route covers 0 to 100% in order', () => {
  for (const { stops, faces, tilts, lamps } of ROUTES) {
    const times = stops.map(stop => stop.at)
    assert.ok(times.every((at, i) => i === 0 || at > times[i - 1]), times.join())
    assert.deepEqual([times[0], times.at(-1)], [0, 100])
    for (const track of [faces, tilts, lamps]) assert.ok(track.every(({ at }, i) => at >= (track[i - 1]?.at ?? 0) && at <= 100))
  }
})

test('wheels roll without slipping, backwards in reverse, and lock in a slide', () => {
  assert.deepEqual(angles([roll(LAP, 1), wait(1), roll(0, 1)]), [0, 360, 360, 0])
  assert.deepEqual(angles([roll(-LAP, 1)], { face: -1 }), [0, 360])
  assert.deepEqual(angles([drift(LAP, 1), roll(0, 1)]), [0, 0, 360])
  assert.deepEqual(angles([launch(LAP, 1)]), [0, 720, 1080])
})

test('the reversing lamp is lit only while the car reverses', () => {
  assert.deepEqual(make([roll(10, 1), roll(0, 1), wait(2)]).reverses, [{ from: 25, to: 50 }])
  assert.deepEqual(make([drift(10, 1), roll(20, 1)]).reverses, [{ from: 50, to: 100 }])
})

test('a drift turns the car round and smokes, a launch smokes behind it', () => {
  const { faces, smoke } = make([drift(100, 1), launch(0, 1)])
  assert.deepEqual([faces[0].value, faces.at(-1).value], [1, -1])
  assert.ok(smoke.some(puff => puff.time < 1 && puff.side === 1) && smoke.some(puff => puff.time >= 1 && puff.side === -1))
  assert.deepEqual(make([flash(1)]).smoke, [])
})

test('a turning car never looks thinner than a car seen head-on', () => {
  assert.ok(make([drift(100, 1)]).faces.every(({ value }) => Math.abs(value) >= 0.4))
})

test('the car jumps back to the start of a loop only where nobody sees it', () => {
  for (const [{ stops, faces }, width] of [[HEADER_DRIVE, 840], [STATS_DRIVE, 840], [WEEK_DRIVE, 840], ...cardRoutes(4).map(r => [r, 413])]) {
    const [first, last] = [stops[0].x, stops.at(-1).x]
    assert.ok([first, last].every(x => x < 0 || x > width) || (first === last && faces[0].value === faces.at(-1).value))
  }
})

test('the car on the language bar never leaves it and ends as it began', () => {
  const half = (BAR_DRIVE.scale * 471) / 2
  assert.ok(BAR_DRIVE.stops.every(({ x }) => x - half >= 24 && x + half <= 814))
  assert.deepEqual([BAR_DRIVE.stops[0].x, BAR_DRIVE.faces[0].value], [BAR_DRIVE.stops.at(-1).x, BAR_DRIVE.faces.at(-1).value])
})

test('one car tours the cards: right, then left, then right', () => {
  const routes = cardRoutes(6)
  assert.deepEqual(routes.map(({ stops }) => Math.sign(stops.at(-1).x - stops[0].x)), [1, 1, -1, -1, 1, 1])
  const inside = (r, at) => {
    const next = r.stops.findIndex(stop => stop.at >= at)
    const [a, b] = [r.stops[next - 1], r.stops[next]]
    return a.x !== b.x || (a.x > 0 && a.x < 413)
  }
  const visits = [8, 25, 42, 58, 75, 92].map(at => routes.flatMap((r, i) => (inside(r, at) ? [i] : [])))
  assert.deepEqual(visits, [[0], [1], [3], [2], [4], [5]])
})

test('the car leaves each card facing the way it enters the next', () => {
  const [first, second, fourth, third] = cardRoutes(4)
  assert.equal(first.faces.at(-1).value, second.faces[0].value)
  assert.equal(third.faces.at(-1).value, fourth.faces[0].value)
})
