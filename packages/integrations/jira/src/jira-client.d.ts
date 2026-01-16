declare module 'jira-client' {
  interface JiraClientOptions {
    protocol?: string;
    host: string;
    port?: string | number;
    username?: string;
    password?: string;
    apiVersion?: string;
    strictSSL?: boolean;
    request?: any;
    webhookVersion?: string;
    greenhopperVersion?: string;
    base?: string;
  }

  class JiraClient {
    constructor(options: JiraClientOptions);

    getCurrentUser(): Promise<any>;
    findIssue(issueNumber: string): Promise<any>;
    addNewIssue(issue: any): Promise<any>;
    deleteIssue(issueId: string): Promise<any>;
    updateIssue(issueId: string, issueUpdate: any): Promise<any>;
    listProjects(): Promise<any[]>;
    getProject(projectIdOrKey: string): Promise<any>;
    findRapidView(projectName: string): Promise<any[]>;
    getLastSprintForRapidView(rapidViewId: string): Promise<any>;
    getSprintIssues(rapidViewId: string, sprintId: string): Promise<any>;
    listSprints(rapidViewId: string): Promise<any[]>;
    addIssueToSprint(issueId: string, sprintId: string): Promise<any>;
    issueLink(link: any): Promise<any>;
    getVersions(project: string): Promise<any[]>;
    createVersion(version: any): Promise<any>;
  }

  export = JiraClient;
}
