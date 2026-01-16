import { Octokit } from '@octokit/rest';

/**
 * Create GitHub API client
 */
export function createGitHubClient(accessToken: string): Octokit {
  return new Octokit({
    auth: accessToken,
  });
}

/**
 * Verify GitHub token is valid
 */
export async function verifyGitHubToken(accessToken: string): Promise<boolean> {
  try {
    const octokit = createGitHubClient(accessToken);
    await octokit.rest.users.getAuthenticated();
    return true;
  } catch (error) {
    console.error('Invalid GitHub token:', error);
    return false;
  }
}

/**
 * Get user's repositories
 */
export async function getUserRepositories(accessToken: string) {
  const octokit = createGitHubClient(accessToken);

  const { data } = await octokit.rest.repos.listForAuthenticatedUser({
    sort: 'updated',
    per_page: 100,
  });

  return data.map((repo) => ({
    id: repo.id,
    name: repo.name,
    full_name: repo.full_name,
    owner: repo.owner.login,
    url: repo.html_url,
    description: repo.description,
    private: repo.private,
    default_branch: repo.default_branch,
  }));
}

/**
 * Get repository branches
 */
export async function getRepositoryBranches(
  accessToken: string,
  owner: string,
  repo: string
) {
  const octokit = createGitHubClient(accessToken);

  const { data } = await octokit.rest.repos.listBranches({
    owner,
    repo,
    per_page: 100,
  });

  return data.map((branch) => ({
    name: branch.name,
    protected: branch.protected,
    commit: {
      sha: branch.commit.sha,
      url: branch.commit.url,
    },
  }));
}
