import JiraClient from 'jira-client';

export interface JiraConfig {
  host: string;
  email: string;
  apiToken: string;
  protocol?: 'https' | 'http';
  apiVersion?: string;
  strictSSL?: boolean;
}

/**
 * Create Jira client instance
 */
export function createJiraClient(config: JiraConfig): JiraClient {
  return new JiraClient({
    protocol: config.protocol || 'https',
    host: config.host,
    username: config.email,
    password: config.apiToken,
    apiVersion: config.apiVersion || '2',
    strictSSL: config.strictSSL ?? true,
  });
}

/**
 * Test Jira connection
 */
export async function testJiraConnection(config: JiraConfig): Promise<boolean> {
  try {
    const client = createJiraClient(config) as any;
    await client.getCurrentUser();
    return true;
  } catch (error) {
    console.error('Jira connection test failed:', error);
    return false;
  }
}

/**
 * Get Jira projects
 */
export async function getJiraProjects(config: JiraConfig): Promise<any[]> {
  try {
    const client = createJiraClient(config);
    const projects = await client.listProjects();
    return projects;
  } catch (error) {
    console.error('Failed to get Jira projects:', error);
    throw error;
  }
}

/**
 * Get Jira issue types for a project
 */
export async function getIssueTypes(config: JiraConfig, projectKey: string): Promise<any[]> {
  try {
    const client = createJiraClient(config);
    const project = await client.getProject(projectKey);
    return project.issueTypes || [];
  } catch (error) {
    console.error('Failed to get issue types:', error);
    throw error;
  }
}
