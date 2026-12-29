import { drive, HEADER_DRIVE } from './drive.mjs'
import { escapeXml, svg } from './theme.mjs'

const WORD_SECONDS = 4
const MAX_LINE = 52
const MONO_ADVANCE = 0.602
const CARD = { width: 413, height: 146 }
const TAG_GAP = 7

export const panel = (theme, x, y, width, height) =>
  `<rect x="${x + 0.5}" y="${y + 0.5}" width="${width - 1}" height="${height - 1}" rx="12" fill="${theme.card}" stroke="${theme.border}"/>`

const aboutPanel = (theme, { title, rows }) =>
  panel(theme, 500, 14, 340, 148) +
  `<text x="522" y="40" font-size="12" fill="${theme.muted}">${escapeXml(title)}</text><path stroke="${theme.border}" d="M522 51.5H818"/>` +
  rows.map(([key, value], i) => {
    const y = Math.round(71 + (i * 76) / Math.max(1, rows.length - 1))
    return `<text class="mono" x="522" y="${y}" font-size="12" fill="${theme.accent}">${escapeXml(key)}</text>` +
      `<text class="mono" x="818" y="${y}" font-size="12" fill="${theme.text}" text-anchor="end">${escapeXml(value)}</text>`
  }).join('')

const wordStyle = count => {
  const share = 100 / count
  return `.word{opacity:0;animation:word ${count * WORD_SECONDS}s linear infinite}` +
    `@keyframes word{0%{opacity:0}${(share * 0.1).toFixed(2)}%,${(share * 0.9).toFixed(2)}%{opacity:1}${share.toFixed(2)}%,100%{opacity:0}}` +
    '@media(prefers-reduced-motion:reduce){.word{animation:none}.word:first-of-type{opacity:1}}'
}

export const header = (theme, { greeting, name, build, about }) => {
  const ride = drive(theme, HEADER_DRIVE)
  return svg({
    width: 840,
    height: 250,
    title: `${greeting} ${name}. I build ${build.join(', ')}. A blue IONIQ 5 N drives by.`,
    style: ride.style + wordStyle(build.length),
    body: `<text y="38" font-size="18" fill="${theme.muted}">${escapeXml(greeting)}</text>` +
      `<text x="-1" y="102" font-size="66" font-weight="700" letter-spacing="-2" fill="${theme.text}">${escapeXml(name)}</text>` +
      `<text y="144" font-size="22" fill="${theme.muted}">I build</text><g>` +
      // An invisible "I build " in front keeps each word in place, whatever the font is.
      build.map((word, i) => `<text class="word" y="144" font-size="22" font-weight="500" fill="${theme.accent}" style="animation-delay:${i * WORD_SECONDS}s"><tspan font-weight="400" fill-opacity="0">I build </tspan>${escapeXml(word)}</text>`).join('') +
      `</g>${aboutPanel(theme, about)}<path stroke="${theme.border}" d="M0 244.5H840"/><g transform="translate(0 244)">${ride.body}</g>`,
  })
}

const tagWidth = label => Math.round(label.length * 11 * MONO_ADVANCE + 18)

const tags = (theme, labels) =>
  labels.reduce(({ x, body }, label) => ({
    x: x + tagWidth(label) + TAG_GAP,
    body: `${body}<rect x="${x + 0.5}" y="96.5" width="${tagWidth(label)}" height="20" rx="10" fill="none" stroke="${theme.border}"/>` +
      `<text class="mono" x="${x + tagWidth(label) / 2 + 0.5}" y="110.5" font-size="11" fill="${theme.accent}" text-anchor="middle">${escapeXml(label)}</text>`,
  }), { x: 24, body: '' }).body

const checkFit = ({ name, text, tags: labels }) => {
  if (text.length > 2 || text.some(line => line.length > MAX_LINE)) throw new Error(`The text of "${name}" needs at most 2 lines of ${MAX_LINE} characters.`)
  const width = labels.reduce((sum, label) => sum + tagWidth(label) + TAG_GAP, -TAG_GAP)
  if (width > CARD.width - 48) throw new Error(`The tags of "${name}" are ${width - CARD.width + 48} pixels too wide.`)
}

export const companyCard = (theme, company, route) => {
  checkFit(company)
  const { name, role, period, text, tags: labels } = company
  const ride = drive(theme, route)
  return svg({
    width: CARD.width,
    height: CARD.height,
    title: `${name}, ${role}, ${period}: ${text.join(' ')}`,
    style: ride.style,
    body: panel(theme, 0, 0, CARD.width, CARD.height) +
      `<clipPath id="card"><rect x="1" y="1" width="${CARD.width - 2}" height="${CARD.height - 2}" rx="11"/></clipPath>` +
      `<g clip-path="url(#card)"><g transform="translate(0 ${CARD.height - 1})">${ride.body}</g></g>` +
      `<text x="24" y="37" font-size="18" font-weight="600" fill="${theme.text}">${escapeXml(name)}<tspan dx="10" font-size="12.5" font-weight="400" fill="${theme.muted}">${escapeXml(`${role} · ${period}`)}</tspan></text>` +
      text.map((line, i) => `<text x="24" y="${61 + i * 19}" font-size="13.5" fill="${theme.muted}">${escapeXml(line)}</text>`).join('') +
      tags(theme, labels) +
      `<path fill="none" stroke="${theme.accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" d="M372 31h16m-7-7l7 7l-7 7"/>`,
  })
}
