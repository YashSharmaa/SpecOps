import { createGitHubClient } from './client';

export interface FileToUpload {
  path: string;
  content: string;
  encoding?: 'utf-8' | 'base64';
}

/**
 * Push files to GitHub repository
 */
export async function pushFilesToGitHub(params: {
  accessToken: string;
  owner: string;
  repo: string;
  branch: string;
  files: FileToUpload[];
  commitMessage: string;
  authorName?: string;
  authorEmail?: string;
}): Promise<{
  success: boolean;
  commitSha?: string;
  commitUrl?: string;
  error?: string;
}> {
  try {
    const octokit = createGitHubClient(params.accessToken);

    // Get the latest commit SHA for the branch
    const { data: refData } = await octokit.rest.git.getRef({
      owner: params.owner,
      repo: params.repo,
      ref: `heads/${params.branch}`,
    });

    const latestCommitSha = refData.object.sha;

    // Get the tree for the latest commit
    const { data: commitData } = await octokit.rest.git.getCommit({
      owner: params.owner,
      repo: params.repo,
      commit_sha: latestCommitSha,
    });

    const baseTreeSha = commitData.tree.sha;

    // Create blobs for each file
    const blobs = await Promise.all(
      params.files.map(async (file) => {
        const { data: blobData } = await octokit.rest.git.createBlob({
          owner: params.owner,
          repo: params.repo,
          content: file.encoding === 'base64' ? file.content : Buffer.from(file.content).toString('base64'),
          encoding: 'base64',
        });

        return {
          path: file.path,
          mode: '100644' as const,
          type: 'blob' as const,
          sha: blobData.sha,
        };
      })
    );

    // Create a new tree
    const { data: newTree } = await octokit.rest.git.createTree({
      owner: params.owner,
      repo: params.repo,
      base_tree: baseTreeSha,
      tree: blobs,
    });

    // Create a new commit
    const { data: newCommit } = await octokit.rest.git.createCommit({
      owner: params.owner,
      repo: params.repo,
      message: params.commitMessage,
      tree: newTree.sha,
      parents: [latestCommitSha],
      author: params.authorName && params.authorEmail
        ? {
            name: params.authorName,
            email: params.authorEmail,
          }
        : undefined,
    });

    // Update the reference to point to the new commit
    await octokit.rest.git.updateRef({
      owner: params.owner,
      repo: params.repo,
      ref: `heads/${params.branch}`,
      sha: newCommit.sha,
    });

    return {
      success: true,
      commitSha: newCommit.sha,
      commitUrl: `https://github.com/${params.owner}/${params.repo}/commit/${newCommit.sha}`,
    };
  } catch (error) {
    console.error('Error pushing to GitHub:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Push a single file to GitHub
 */
export async function pushSingleFile(params: {
  accessToken: string;
  owner: string;
  repo: string;
  branch: string;
  filePath: string;
  content: string;
  commitMessage: string;
  authorName?: string;
  authorEmail?: string;
}): Promise<{
  success: boolean;
  commitSha?: string;
  error?: string;
}> {
  const result = await pushFilesToGitHub({
    accessToken: params.accessToken,
    owner: params.owner,
    repo: params.repo,
    branch: params.branch,
    files: [
      {
        path: params.filePath,
        content: params.content,
      },
    ],
    commitMessage: params.commitMessage,
    authorName: params.authorName,
    authorEmail: params.authorEmail,
  });

  return result;
}
