/**
 * CSV Export functionality for tasks and requirements
 */

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority?: string;
  status?: string;
  assignee?: string;
  estimatedEffort?: string;
  requirementId?: string;
}

export interface Requirement {
  id: string;
  title: string;
  description: string;
  priority: string;
  status?: string;
  acceptanceCriteria?: string;
}

/**
 * Export tasks to CSV
 */
export function exportTasksToCSV(tasks: Task[]): string {
  const headers = [
    'ID',
    'Title',
    'Description',
    'Priority',
    'Status',
    'Assignee',
    'Estimated Effort',
    'Requirement ID',
  ];

  const rows = tasks.map((task) => [
    escapeCSV(task.id),
    escapeCSV(task.title),
    escapeCSV(task.description || ''),
    escapeCSV(task.priority || ''),
    escapeCSV(task.status || ''),
    escapeCSV(task.assignee || ''),
    escapeCSV(task.estimatedEffort || ''),
    escapeCSV(task.requirementId || ''),
  ]);

  return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
}

/**
 * Export requirements to CSV
 */
export function exportRequirementsToCSV(requirements: Requirement[]): string {
  const headers = ['ID', 'Title', 'Description', 'Priority', 'Status', 'Acceptance Criteria'];

  const rows = requirements.map((req) => [
    escapeCSV(req.id),
    escapeCSV(req.title),
    escapeCSV(req.description),
    escapeCSV(req.priority),
    escapeCSV(req.status || ''),
    escapeCSV(req.acceptanceCriteria || ''),
  ]);

  return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
}

/**
 * Escape CSV values
 */
function escapeCSV(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Parse task list from markdown content
 */
export function extractTasksFromMarkdown(content: string): Task[] {
  const tasks: Task[] = [];
  const taskRegex = /TASK-(\d+):\s*(.+?)(?:\n|$)/gi;

  let match;
  while ((match = taskRegex.exec(content)) !== null) {
    tasks.push({
      id: `TASK-${match[1]}`,
      title: match[2].trim(),
    });
  }

  return tasks;
}

/**
 * Parse requirements from markdown content
 */
export function extractRequirementsFromMarkdown(content: string): Requirement[] {
  const requirements: Requirement[] = [];
  const reqRegex = /REQ-(\d+):\s*(.+?)(?:\n|$)/gi;

  let match;
  while ((match = reqRegex.exec(content)) !== null) {
    requirements.push({
      id: `REQ-${match[1]}`,
      title: match[2].trim(),
      description: match[2].trim(),
      priority: 'Medium',
    });
  }

  return requirements;
}
