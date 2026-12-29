// Draws the README cards. Edit scripts/profile.json, then run: node scripts/render.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { companyCard, header } from './lib/cards.mjs'
import { cardRoutes } from './lib/drive.mjs'
import { THEMES } from './lib/theme.mjs'

const OUTPUT = new URL('../assets/cards/', import.meta.url)

export const loadProfile = async () =>
  JSON.parse(await readFile(new URL('./profile.json', import.meta.url), 'utf8'))

/** Every card as [file name, SVG]. */
export const renderAll = profile => {
  const routes = cardRoutes(profile.companies.length)
  return Object.entries(THEMES).flatMap(([name, theme]) => [
    [`header-${name}.svg`, header(theme, profile)],
    ...profile.companies.map((company, i) => [`${company.id}-${name}.svg`, companyCard(theme, company, routes[i])]),
  ])
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const cards = renderAll(await loadProfile())
  await mkdir(OUTPUT, { recursive: true })
  await Promise.all(cards.map(([file, content]) => writeFile(new URL(file, OUTPUT), content)))
  process.stdout.write(`Wrote ${cards.length} cards to assets/cards\n`)
}
