import { clip, facts, title, WIDTH } from './activity-cards.mjs'
import { panel } from './cards.mjs'
import { drive, WEEK_DRIVE } from './drive.mjs'
import { escapeXml, svg } from './theme.mjs'

const HEIGHT = 228
const COLUMN = 224
const ICONS = {
  clock: 'M14.5 8a6.5 6.5 0 1 1-13 0a6.5 6.5 0 0 1 13 0M8 4v4l2.5 1.5',
  pulse: 'M1 8h3l2-5l4 10l2-5h3',
  code: 'M5 4L1 8l4 4M11 4l4 4l-4 4',
  terminal: 'M1.5 2.5h13v11h-13zM4.5 6l2 2l-2 2M8.5 10h3',
  chip: 'M4 4h8v8H4zM6 1.5V4M10 1.5V4M6 12v2.5M10 12v2.5M1.5 6H4M1.5 10H4M12 6h2.5M12 10h2.5',
}

export const duration = seconds => {
  const [amount, unit] = seconds >= 3600 ? [Math.round(seconds / 3600), 'hr'] : [Math.round(seconds / 60), 'min']
  return `${amount} ${unit}${amount === 1 ? '' : 's'}`
}

const bars = (theme, x, heading, items) =>
  title(theme, x, 38, heading) +
  (items.length ? '' : `<text x="${x}" y="68" font-size="13" fill="${theme.muted}">Nothing recorded</text>`) +
  items.map(({ name, share }, i) => {
    const y = 68 + i * 27
    const width = Math.max(4, (share / 100) * COLUMN)
    return `<text x="${x}" y="${y}" font-size="13" fill="${theme.muted}">${escapeXml(name)}</text>` +
      `<text class="mono" x="${x + COLUMN}" y="${y}" font-size="12" fill="${theme.text}" text-anchor="end">${share}%</text>` +
      `<rect x="${x}" y="${y + 6}" width="${COLUMN}" height="5" rx="2.5" fill="${theme.blues[4]}" opacity=".55"/>` +
      `<rect x="${x}" y="${y + 6}" width="${width.toFixed(1)}" height="5" rx="2.5" fill="${theme.blues[i === 0 ? 0 : 1]}"/>`
  }).join('')

export const wakatimeCard = (theme, { seconds, secondsPerDay, languages, editors, systems }) => {
  const ride = drive(theme, WEEK_DRIVE)
  const first = items => items[0]?.name ?? '–'
  const rows = [
    { icon: ICONS.clock, label: 'Coding', value: duration(seconds) },
    { icon: ICONS.pulse, label: 'Per day', value: duration(secondsPerDay) },
    { icon: ICONS.code, label: 'Mostly in', value: first(languages) },
    { icon: ICONS.terminal, label: 'Coding with', value: first(editors) },
    { icon: ICONS.chip, label: 'Using', value: systems.map(({ name, share }) => `${name} ${share}%`).slice(0, 2).join(', ') || '–' },
  ]
  const list = items => items.map(({ name, share }) => `${name} ${share}%`).join(', ') || 'nothing recorded'
  return svg({
    width: WIDTH,
    height: HEIGHT,
    title: `WakaTime, past week. ${rows.map(({ label, value }) => `${label}: ${value}`).join(', ')}. Languages: ${list(languages)}. Editors: ${list(editors)}.`,
    style: ride.style,
    body: panel(theme, 0, 0, WIDTH, HEIGHT) + clip(HEIGHT) + facts(theme, 'WakaTime', 'past week', rows) +
      bars(theme, 344, 'Languages', languages) + bars(theme, 592, 'Editors', editors) +
      `<path stroke="${theme.border}" d="M320.5 28V196"/>` +
      `<g clip-path="url(#card)"><g transform="translate(0 ${HEIGHT - 1})">${ride.body}</g></g>`,
  })
}
