import assert from 'node:assert/strict'
import { test } from 'node:test'
import { languagesCard, statsCard } from './lib/activity-cards.mjs'
import { fetchActivity, languageShares, rank, summarize } from './lib/github.mjs'
import { THEMES } from './lib/theme.mjs'

const days = [['2025-12-31', 9], ...Array.from({ length: 12 }, (_, i) => [`2026-${String(i + 1).padStart(2, '0')}-15`, i + 1])]
const user = {
  followers: { totalCount: 10 }, pullRequests: { totalCount: 50 }, issues: { totalCount: 25 },
  repositoriesContributedTo: { totalCount: 4 }, repositories: { nodes: [{ stargazerCount: 30 }, { stargazerCount: 20 }] },
  contributionsCollection: {
    totalCommitContributions: 1250, totalPullRequestContributions: 7, totalIssueContributions: 1,
    totalPullRequestReviewContributions: 10, restrictedContributionsCount: 0,
    contributionCalendar: { weeks: [{ contributionDays: days.map(([date, contributionCount]) => ({ date, contributionCount })) }] },
  },
}
const repo = (commits, sizes) => ({
  contributions: { totalCount: commits },
  repository: { languages: { edges: Object.entries(sizes).map(([name, size]) => ({ size, node: { name } })) } },
})
const withFetch = async (reply, run) => {
  const original = globalThis.fetch
  globalThis.fetch = reply
  try { return await run() } finally { globalThis.fetch = original }
}

test('rank matches github-readme-stats', () => {
  const average = rank({ commits: 250, pullRequests: 50, issues: 25, reviews: 10, stars: 50, followers: 10 })
  assert.deepEqual(average, { level: 'B+', percentile: 46.09375 })
  assert.equal(rank({ commits: 0, pullRequests: 0, issues: 0, reviews: 0, stars: 0, followers: 0 }).level, 'C')
})

test('the summary keeps the last twelve months and adds up the stars', () => {
  const { months, commits, contributedTo } = summarize(user)
  assert.deepEqual([months.length, months[0], months.at(-1)], [12, { month: '2026-01', count: 1 }, { month: '2026-12', count: 12 }])
  assert.deepEqual([commits, contributedTo], [1250, 4])
})

test('a token that cannot see private work is reported instead of drawing zeros', () => {
  const blind = { ...user.contributionsCollection, totalCommitContributions: 0, totalPullRequestContributions: 0, totalIssueContributions: 0, totalPullRequestReviewContributions: 0, restrictedContributionsCount: 506 }
  assert.throws(() => summarize({ ...user, contributionsCollection: blind }), /cannot see the private repositories/)
})

test('languages are weighted by commits, not by size', () => {
  const shares = languageShares([repo(90, { TypeScript: 10, CSS: 990 }), repo(10, { Go: 50_000 }), repo(5, {})], ['CSS'])
  assert.deepEqual(shares, [{ name: 'TypeScript', share: 90 }, { name: 'Go', share: 10 }])
  assert.deepEqual(languageShares([repo(4, { A: 1, B: 1, C: 1, D: 1 })], [], 2).map(l => [l.name, l.share]), [['A', 25], ['B', 25], ['Other', 50]])
  assert.throws(() => languageShares([], []), /No commits/)
})

test('activity is fetched and drawn; failures are reported without the token', async () => {
  const busy = { ...user, contributionsCollection: { ...user.contributionsCollection, commitContributionsByRepository: [repo(3, { Go: 1 })] } }
  const reply = async () => ({ ok: true, json: async () => ({ data: { user: busy } }) })
  const activity = await withFetch(reply, () => fetchActivity({ token: 'token-value', login: 'someone', hidden: [] }))
  assert.match(statsCard(THEMES.dark, activity), /1,250/)
  assert.match(languagesCard(THEMES.light, activity.languages), /Go 100\.0%/)
  const fails = (answer, pattern) => assert.rejects(withFetch(async () => answer, () => fetchActivity({ token: 'token-value', login: 'someone', hidden: [] })),
    error => pattern.test(error.message) && !error.message.includes('token-value'))
  await fails({ ok: false, status: 401 }, /401.*expired/)
  await fails({ ok: true, json: async () => ({ errors: [{ message: 'rate limited' }] }) }, /rate limited/)
})
