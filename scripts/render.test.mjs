import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { companyCard } from './lib/cards.mjs'
import { cardRoutes } from './lib/drive.mjs'
import { escapeXml, THEMES } from './lib/theme.mjs'
import { loadProfile, renderAll } from './render.mjs'

const root = new URL('../', import.meta.url)
const profile = await loadProfile()
const company = profile.companies[0]
const [route] = cardRoutes(1)

test('text that does not fit a card is reported', () => {
  assert.throws(() => companyCard(THEMES.dark, { ...company, text: ['x'.repeat(53)] }, route), /at most 2 lines/)
  assert.throws(() => companyCard(THEMES.dark, { ...company, text: ['a', 'b', 'c'] }, route), /at most 2 lines/)
  assert.throws(() => companyCard(THEMES.dark, { ...company, tags: Array(8).fill('PostgreSQL') }, route), /pixels too wide/)
})

test('text from the profile is escaped', () => {
  assert.equal(escapeXml('<a & "b">'), '&lt;a &amp; &quot;b&quot;&gt;')
  assert.ok(!companyCard(THEMES.light, { ...company, name: '<script>' }, route).includes('<script>'))
})

test('the committed cards match the profile', async () => {
  for (const [file, content] of renderAll(profile)) {
    assert.equal(await readFile(new URL(`assets/cards/${file}`, root), 'utf8'), content, `${file} is stale: run node scripts/render.mjs`)
  }
})

test('the README uses every card and has no missing local image', async () => {
  const readme = await readFile(new URL('README.md', root), 'utf8')
  const paths = [...readme.matchAll(/(?:src|srcset)="(?!https?:)([^"]+)"/g)].map(m => m[1])
  assert.deepEqual([...paths].sort(), renderAll(profile).map(([file]) => `assets/cards/${file}`).sort())
  await Promise.all(paths.map(path => access(new URL(path, root))))
})

test('every company card links to its homepage', async () => {
  const readme = await readFile(new URL('README.md', root), 'utf8')
  for (const { id, url } of profile.companies) assert.match(readme, new RegExp(`<a href="${url}"><picture><source[^>]*cards/${id}-dark`))
})

test('no srcset has a comma, because GitHub cuts the address there', async () => {
  const readme = await readFile(new URL('README.md', root), 'utf8')
  const sources = [...readme.matchAll(/srcset="([^"]*)"/g)].map(([, address]) => address)
  assert.ok(sources.length > 0)
  assert.deepEqual(sources.filter((address) => address.includes(',')), [])
})
