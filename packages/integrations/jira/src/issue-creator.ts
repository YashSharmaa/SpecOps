import { createJiraClient, JiraConfig } from './client';

export interface JiraIssue {
  summary: string;
  description: string;
  issueType: string;
  priority?: string;
  labels?: string[];
  assignee?: string;
  dueDate?: string;
  customFields?: Record<string, any>;
}

/**
 * Create a Jira issue
 */
export async function createJiraIssue(
  config: JiraConfig,
  projectKey: string,
  issue: JiraIssue
): Promise<any> {
  try {
    const client = createJiraClient(config);

    const issueData: any = {
      fields: {
        project: {
          key: projectKey,
        },
        summary: issue.summary,
        description: issue.description,
        issuetype: {
          name: issue.issueType || 'Task',
        },
      },
    };

    if (issue.priority) {
      issueData.fields.priority = { name: issue.priority };
    }

    if (issue.labels && issue.labels.length > 0) {
      issueData.fields.labels = issue.labels;
    }

    if (issue.assignee) {
      issueData.fields.assignee = { name: issue.assignee };
    }

    if (issue.dueDate) {
      issueData.fields.duedate = issue.dueDate;
    }

    // Add custom fields
    if (issue.customFields) {
      Object.assign(issueData.fields, issue.customFields);
    }

    const createdIssue = await client.addNewIssue(issueData);
    return createdIssue;
  } catch (error) {
    console.error('Failed to create Jira issue:', error);
    throw error;
  }
}

/**
 * Create multiple Jira issues in batch
 */
export async function createJiraIssuesBatch(
  config: JiraConfig,
  projectKey: string,
  issues: JiraIssue[]
): Promise<{ created: any[]; errors: any[] }> {
  const created: any[] = [];
  const errors: any[] = [];

  for (const issue of issues) {
    try {
      const createdIssue = await createJiraIssue(config, projectKey, issue);
      created.push(createdIssue);
    } catch (error) {
      errors.push({
        issue: issue.summary,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  return { created, errors };
}

/**
 * Map tasks from engineering plan to Jira issues
 */
export function mapTasksToJiraIssues(tasks: any[]): JiraIssue[] {
  return tasks.map((task) => ({
    summary: task.title || task.description,
    description: task.details || task.description || '',
    issueType: task.type || 'Task',
    priority: mapPriority(task.priority),
    labels: ['spec-orchestrator', task.id].filter(Boolean),
  }));
}

function mapPriority(priority: string): string {
  const priorityMap: Record<string, string> = {
    P0: 'Highest',
    P1: 'High',
    P2: 'Medium',
    P3: 'Low',
    critical: 'Highest',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
  };

  return priorityMap[priority] || 'Medium';
}
