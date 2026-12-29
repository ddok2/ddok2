// Reads the past week from the WakaTime API and keeps only what the card shows.
// The answer also holds project and machine names. They are private and must never get past `summarizeWeek`.
const API = 'https://wakatime.com/api/v1/users/current/stats/last_7_days'
const TRIES = 3
const LIMIT = 5

const request = async key => {
  const response = await fetch(API, {
    headers: { authorization: `Basic ${Buffer.from(key).toString('base64')}`, 'user-agent': 'profile-cards' },
    signal: AbortSignal.timeout(30_000),
  })
  if (!response.ok) throw new Error(`WakaTime answered ${response.status}. Check the WAKATIME_API_KEY secret.`)
  return (await response.json()).data
}

const shares = (items = []) =>
  items.map(({ name, percent }) => ({ name, share: Math.round(percent) })).filter(({ share }) => share > 0).slice(0, LIMIT)

export const summarizeWeek = data => ({
  seconds: data.total_seconds_including_other_language ?? data.total_seconds,
  secondsPerDay: data.daily_average_including_other_language ?? data.daily_average ?? 0,
  languages: shares(data.languages),
  editors: shares(data.editors),
  systems: shares(data.operating_systems),
})

/** WakaTime may still be calculating the week, so an answer without totals is asked for again after `pause` milliseconds. */
export const fetchWeek = async ({ key, pause = 10_000, tries = TRIES }) => {
  const data = await request(key)
  if (Number.isFinite(data?.total_seconds)) return summarizeWeek(data)
  if (tries <= 1) throw new Error('WakaTime is still calculating the past week. Run the workflow again later.')
  await new Promise(resolve => setTimeout(resolve, pause))
  return fetchWeek({ key, pause, tries: tries - 1 })
}
