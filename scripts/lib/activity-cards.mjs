import { panel } from './cards.mjs'
import { BAR_DRIVE, drive, STATS_DRIVE } from './drive.mjs'
import { escapeXml, svg } from './theme.mjs'

export const WIDTH = 840
// Average letter width of the legend text
const LETTER = 7.1
const BAR = { x: 24, width: WIDTH - 48, height: 8 }
const ICONS = {
  commits: 'M1 8h4M11 8h4M11 8a3 3 0 1 1-6 0a3 3 0 0 1 6 0',
  pullRequests: 'M4 6v6M4 6a2 2 0 1 0 0-4a2 2 0 0 0 0 4M4 15a2 2 0 1 0 0-4M12 15a2 2 0 1 0 0-4a2 2 0 0 0 0 4M4 15a2 2 0 0 1 0-4M12 11V6q0-2-2-2H8m2-2L8 4l2 2',
  issues: 'M14.5 8a6.5 6.5 0 1 1-13 0a6.5 6.5 0 0 1 13 0M8.6 8a.6.6 0 1 1-1.2 0a.6.6 0 0 1 1.2 0',
  reviews: 'M1 8q7-9.5 14 0q-7 9.5-14 0M10 8a2 2 0 1 1-4 0a2 2 0 0 1 4 0',
  contributedTo: 'M3 13V3q0-1.5 1.5-1.5H13v13H4.5Q3 14.5 3 13q0-1.5 1.5-1.5H13',
}
const ROWS = [['commits', 'Commits'], ['pullRequests', 'Pull requests'], ['issues', 'Issues'], ['reviews', 'Code reviews'], ['contributedTo', 'Contributed to']]
const number = value => value.toLocaleString('en-US')

export const title = (theme, x, y, content, anchor = 'start') =>
  `<text x="${x}" y="${y}" font-size="15" font-weight="600" fill="${theme.text}" text-anchor="${anchor}">${content}</text>`

export const clip = height => `<clipPath id="card"><rect x="1" y="1" width="${WIDTH - 2}" height="${height - 2}" rx="11"/></clipPath>`

/** The left column of a card: a heading with its period above rows of an icon, a label and a value. */
export const facts = (theme, heading, period, rows) =>
  title(theme, 24, 38, heading) +
  `<text class="mono" x="296" y="38" font-size="12" fill="${theme.accent}" text-anchor="end">${period}</text>` +
  rows.map(({ icon, label, value }, i) => {
    const y = 73 + i * 29
    return `<path transform="translate(24 ${y - 12.5})" fill="none" stroke="${theme.accent}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" d="${icon}"/>` +
      `<text x="52" y="${y}" font-size="13.5" fill="${theme.muted}">${label}</text>` +
      `<text class="mono" x="296" y="${y}" font-size="13.5" font-weight="700" fill="${theme.text}" text-anchor="end">${escapeXml(value)}</text>`
  }).join('')

const rankRing = (theme, { level, percentile }) => {
  const radius = 46
  const length = 2 * Math.PI * radius
  const ring = `cx="392" cy="124" r="${radius}" fill="none" stroke-width="6"`
  return title(theme, 392, 38, 'Rank', 'middle') +
    `<circle ${ring} stroke="${theme.blues[4]}"/>` +
    `<circle ${ring} stroke="${theme.blues[0]}" stroke-linecap="round" stroke-dasharray="${(length * (1 - percentile / 100)).toFixed(1)} ${length.toFixed(1)}" transform="rotate(-90 392 124)"/>` +
    `<text x="392" y="134" font-size="28" font-weight="700" fill="${theme.text}" text-anchor="middle">${level}</text>`
}

const monthBars = (theme, months) => {
  const busiest = Math.max(...months.map(({ count }) => count), 1)
  return title(theme, 488, 38, 'Contributions by month') +
    months.map(({ month, count }, i) => {
      const x = 488 + i * 27.6
      const height = Math.max(2, (count / busiest) * 100)
      const top = count === busiest
      const letter = 'JFMAMJJASOND'[Number(month.slice(5)) - 1]
      return `<rect x="${x.toFixed(1)}" y="${(172 - height).toFixed(1)}" width="20" height="${height.toFixed(1)}" rx="${Math.min(3, height / 2).toFixed(1)}" fill="${theme.blues[top ? 0 : 1]}"/>` +
        `<text class="mono" x="${(x + 10).toFixed(1)}" y="189" font-size="11" fill="${theme.accent}" text-anchor="middle">${letter}</text>` +
        (top ? `<text class="mono" x="${(x + 10).toFixed(1)}" y="65" font-size="11" fill="${theme.text}" text-anchor="middle">${number(count)}</text>` : '')
    }).join('')
}

export const statsCard = (theme, stats) => {
  const height = 228
  const ride = drive(theme, STATS_DRIVE)
  return svg({
    width: WIDTH,
    height,
    title: `GitHub stats, past year. ${ROWS.map(([key, label]) => `${label}: ${number(stats[key])}`).join(', ')}. Rank: ${stats.rank.level}.`,
    style: ride.style,
    body: panel(theme, 0, 0, WIDTH, height) + clip(height) +
      facts(theme, 'GitHub stats', 'past year', ROWS.map(([key, label]) => ({ icon: ICONS[key], label, value: number(stats[key]) }))) +
      rankRing(theme, stats.rank) + monthBars(theme, stats.months) +
      `<path stroke="${theme.border}" d="M320.5 28V196M464.5 28V196"/>` +
      `<g clip-path="url(#card)"><g transform="translate(0 ${height - 1})">${ride.body}</g></g>`,
  })
}

export const languagesCard = (theme, languages) => {
  const height = 138
  const road = 76
  const ride = drive(theme, BAR_DRIVE)
  const color = (name, i) => theme.blues[name === 'Other' ? 5 : i]
  const { body: bar } = languages.reduce(({ x, body }, { name, share }, i) => {
    const width = (share / 100) * BAR.width
    return { x: x + width, body: `${body}<rect x="${x.toFixed(1)}" y="${road}" width="${Math.max(1, width - 2).toFixed(1)}" height="${BAR.height}" rx="2" fill="${color(name, i)}"/>` }
  }, { x: BAR.x, body: '' })
  const labels = languages.map(({ name, share }) => `${name} ${share.toFixed(1)}%`)
  const widths = labels.map(label => 15 + label.length * LETTER)
  const gap = Math.min(30, (WIDTH - 48 - widths.reduce((sum, width) => sum + width, 0)) / Math.max(1, labels.length - 1))
  const { body: legend } = labels.reduce(({ x, body }, label, i) => ({
    x: x + widths[i] + gap,
    body: `${body}<circle cx="${(x + 4).toFixed(1)}" cy="109" r="4" fill="${color(languages[i].name, i)}"/>` +
      `<text x="${(x + 15).toFixed(1)}" y="113.5" font-size="13" fill="${theme.muted}">${escapeXml(label)}</text>`,
  }), { x: 24, body: '' })
  return svg({
    width: WIDTH,
    height,
    title: `Languages by commits, past year. ${labels.join(', ')}.`,
    style: ride.style,
    body: panel(theme, 0, 0, WIDTH, height) + title(theme, 24, 36, 'Languages') +
      // The ends of the bar are rounder than the gaps inside it.
      `<clipPath id="bar"><rect x="${BAR.x}" y="${road}" width="${BAR.width - 2}" height="${BAR.height}" rx="4"/></clipPath>` +
      `<text class="mono" x="816" y="36" font-size="12" fill="${theme.accent}" text-anchor="end">by commits, past year</text>` +
      `<g clip-path="url(#bar)">${bar}</g><g transform="translate(0 ${road})">${ride.body}</g>${legend}`,
  })
}
