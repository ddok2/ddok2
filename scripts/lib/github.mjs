// Reads the past year of activity from the GitHub GraphQL API and reduces it to the totals shown on the cards.
const API = 'https://api.github.com/graphql'

const QUERY = `query($login:String!){user(login:$login){
  followers{totalCount} pullRequests{totalCount} issues{totalCount}
  repositoriesContributedTo(contributionTypes:[COMMIT,ISSUE,PULL_REQUEST,REPOSITORY]){totalCount}
  repositories(first:100,ownerAffiliations:OWNER,isFork:false,orderBy:{field:STARGAZERS,direction:DESC}){nodes{stargazerCount}}
  contributionsCollection{
    totalCommitContributions totalPullRequestContributions totalIssueContributions
    totalPullRequestReviewContributions restrictedContributionsCount
    contributionCalendar{weeks{contributionDays{date contributionCount}}}
    commitContributionsByRepository(maxRepositories:100){
      contributions{totalCount}
      repository{languages(first:20,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}
    }
  }}}`

const request = async (token, query, variables) => {
  const response = await fetch(API, {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'profile-cards' },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(30_000),
  })
  if (!response.ok) throw new Error(`GitHub answered ${response.status}. Check that the GH_TOKEN secret has not expired.`)
  const { data, errors } = await response.json()
  if (errors?.length || !data?.user) throw new Error(`GitHub query failed: ${errors?.[0]?.message ?? 'no such user'}`)
  return data.user
}

/** The rank of github-readme-stats: a weighted percentile of typical GitHub activity, 0 is the best. */
export const rank = ({ commits, pullRequests, issues, reviews, stars, followers }) => {
  const exponential = x => 1 - 2 ** -x
  const logNormal = x => x / (1 + x)
  const score = 2 * exponential(commits / 250) + 3 * exponential(pullRequests / 50) + exponential(issues / 25) +
    exponential(reviews / 2) + 4 * logNormal(stars / 50) + logNormal(followers / 10)
  const percentile = (1 - score / 12) * 100
  const levels = [[1, 'S'], [12.5, 'A+'], [25, 'A'], [37.5, 'A-'], [50, 'B+'], [62.5, 'B'], [75, 'B-'], [87.5, 'C+'], [100, 'C']]
  return { level: levels.find(([limit]) => percentile <= limit)[1], percentile }
}

const byMonth = calendar => {
  const totals = calendar.weeks.flatMap(week => week.contributionDays).reduce((months, { date, contributionCount }) => {
    const month = date.slice(0, 7)
    return { ...months, [month]: (months[month] ?? 0) + contributionCount }
  }, {})
  return Object.entries(totals).sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([month, count]) => ({ month, count }))
}

export const summarize = user => {
  const year = user.contributionsCollection
  const [commits, pullRequests, issues, reviews] = [year.totalCommitContributions, year.totalPullRequestContributions,
    year.totalIssueContributions, year.totalPullRequestReviewContributions]
  if (commits + pullRequests + issues + reviews === 0 && year.restrictedContributionsCount > 0) {
    throw new Error('This token cannot see the private repositories that hold all recent activity. Use a personal token with the repo scope.')
  }
  const stars = user.repositories.nodes.reduce((sum, repository) => sum + repository.stargazerCount, 0)
  return {
    commits, pullRequests, issues, reviews,
    contributedTo: user.repositoriesContributedTo.totalCount,
    months: byMonth(year.contributionCalendar),
    rank: rank({ commits, pullRequests: user.pullRequests.totalCount, issues: user.issues.totalCount, reviews, stars, followers: user.followers.totalCount }),
  }
}

/** Shares of languages. The commits to a repository are split by the languages in it. */
export const languageShares = (repositories, hidden, top = 5) => {
  const weights = repositories.reduce((all, { contributions, repository }) => {
    const languages = (repository.languages?.edges ?? []).filter(({ node }) => !hidden.includes(node.name))
    const size = languages.reduce((sum, edge) => sum + edge.size, 0)
    return languages.reduce((next, edge) => ({
      ...next, [edge.node.name]: (next[edge.node.name] ?? 0) + (contributions.totalCount * edge.size) / size,
    }), all)
  }, {})
  const total = Object.values(weights).reduce((sum, weight) => sum + weight, 0)
  if (total === 0) throw new Error('No commits with a known language were found.')
  const shares = Object.entries(weights).map(([name, weight]) => ({ name, share: (weight / total) * 100 })).sort((a, b) => b.share - a.share)
  const other = shares.slice(top).reduce((sum, { share }) => sum + share, 0)
  return [...shares.slice(0, top), ...(other >= 0.05 ? [{ name: 'Other', share: other }] : [])]
}

export const fetchActivity = async ({ token, login, hidden }) => {
  const user = await request(token, QUERY, { login })
  return { ...summarize(user), languages: languageShares(user.contributionsCollection.commitContributionsByRepository, hidden) }
}
