import assert from 'node:assert/strict'
import { test } from 'node:test'
import { THEMES } from './lib/theme.mjs'
import { duration, wakatimeCard } from './lib/wakatime-card.mjs'
import { fetchWeek, summarizeWeek } from './lib/wakatime.mjs'

const data = {
  total_seconds: 90_000, total_seconds_including_other_language: 100_800, daily_average: 25_200,
  languages: [['Markdown', 52.4], ['TypeScript', 16], ['Other', 14], ['PHP', 5], ['Go', 4], ['Lua', 3]].map(([name, percent]) => ({ name, percent })),
  editors: [{ name: 'Claude Code', percent: 99.7 }, { name: 'ChatGPT', percent: 0.3 }],
  operating_systems: [{ name: 'Mac', percent: 100 }],
  projects: [{ name: 'private-project', percent: 100 }], machines: [{ name: 'private-machine', percent: 100 }],
}
const answer = body => ({ ok: true, json: async () => ({ data: body }) })
const week = async (...answers) => {
  const original = globalThis.fetch
  const queue = [...answers]
  globalThis.fetch = async () => (queue.length > 1 ? queue.shift() : queue[0])
  try { return await fetchWeek({ key: 'key-value', pause: 0 }) } finally { globalThis.fetch = original }
}

test('the week keeps the five largest shares and drops those below one percent', () => {
  const { seconds, secondsPerDay, languages, editors } = summarizeWeek(data)
  assert.deepEqual([seconds, secondsPerDay, languages.length], [100_800, 25_200, 5])
  assert.deepEqual(editors, [{ name: 'Claude Code', share: 100 }])
})

test('project and machine names never reach the summary or the card', async () => {
  const summary = await week(answer(data))
  const card = wakatimeCard(THEMES.light, summary)
  assert.ok(![JSON.stringify(summary), card].some(text => /private-/.test(text)))
  assert.match(card, /Coding: 28 hrs, Per day: 7 hrs, Mostly in: Markdown, Coding with: Claude Code, Using: Mac 100%/)
})

test('a week that is still being calculated is asked for again', async () => {
  assert.equal((await week(answer({ status: 'pending_update' }), answer(data))).seconds, 100_800)
  await assert.rejects(week(answer({ status: 'pending_update' })), /still calculating/)
})

test('a refused key is reported without the key', async () => {
  await assert.rejects(week({ ok: false, status: 401 }), error => /401.*WAKATIME_API_KEY/.test(error.message) && !error.message.includes('key-value'))
})

test('a week without coding still draws a card', () => {
  assert.match(wakatimeCard(THEMES.dark, summarizeWeek({ total_seconds: 0 })), /Coding: 0 mins.*Nothing recorded/s)
})

test('durations are rounded to hours, or minutes below one hour', () => {
  assert.deepEqual([100_800, 3600, 1800, 60].map(duration), ['28 hrs', '1 hr', '30 mins', '1 min'])
})
