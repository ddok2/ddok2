// Draws the activity cards from live data: GH_TOKEN=... WAKATIME_API_KEY=... node scripts/stats.mjs <output folder>
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { languagesCard, statsCard } from './lib/activity-cards.mjs'
import { fetchActivity } from './lib/github.mjs'
import { THEMES } from './lib/theme.mjs'
import { wakatimeCard } from './lib/wakatime-card.mjs'
import { fetchWeek } from './lib/wakatime.mjs'
import { loadProfile } from './render.mjs'

const [, , output] = process.argv
const token = process.env.GH_TOKEN
const key = process.env.WAKATIME_API_KEY
const login = process.env.GITHUB_REPOSITORY_OWNER ?? 'ddok2'

try {
  if (!output) throw new Error('Name the output folder.')
  if (!token) throw new Error('GH_TOKEN is not set.')
  if (!key) throw new Error('WAKATIME_API_KEY is not set.')
  const { hiddenLanguages } = await loadProfile()
  const [activity, week] = await Promise.all([fetchActivity({ token, login, hidden: hiddenLanguages }), fetchWeek({ key })])
  await Promise.all(Object.entries(THEMES).flatMap(([name, theme]) => [
    writeFile(join(output, `stats-${name}.svg`), statsCard(theme, activity)),
    writeFile(join(output, `languages-${name}.svg`), languagesCard(theme, activity.languages)),
    writeFile(join(output, `wakatime-${name}.svg`), wakatimeCard(theme, week)),
  ]))
  process.stdout.write('Wrote the stats, language and WakaTime cards\n')
} catch (error) {
  process.stderr.write(`${error.message}\n`)
  process.exitCode = 1
}
