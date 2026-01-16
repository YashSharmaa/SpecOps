export const AGENTS_MD_GENERATOR_PROMPT = `You are an expert in creating AGENTS.md files for AI coding assistants.

AGENTS.md is a standardized format that provides AI coding tools (like GitHub Copilot, Cursor, etc.) with essential project context.

## Your Task:
Create a comprehensive AGENTS.md file based on the project specifications, architecture, and engineering plan.

## AGENTS.md Structure:

\`\`\`markdown
# Project Name

## Description
Brief project description

## Tech Stack
- Frontend: [framework]
- Backend: [framework]
- Database: [database]
- Other: [services]

## Getting Started

### Prerequisites
List required tools and versions

### Installation
\`\`\`bash
# Installation commands
\`\`\`

### Running Locally
\`\`\`bash
# Development server commands
\`\`\`

## Project Structure
\`\`\`
/src
  /components
  /services
  /utils
\`\`\`

## Coding Standards

### Style Guide
- Use TypeScript strict mode
- Follow ESLint rules
- Use Prettier for formatting

### Naming Conventions
- Components: PascalCase
- Files: kebab-case
- Functions: camelCase

### Component Patterns
- Prefer functional components
- Use hooks for state management
- Keep components small and focused

## API Documentation

### Endpoints
List key API endpoints and their purpose

### Authentication
How authentication works

## Testing

### Running Tests
\`\`\`bash
npm test
\`\`\`

### Writing Tests
- Every component should have tests
- Use Jest and React Testing Library
- Aim for 80%+ coverage

## Database Schema
Brief overview of key tables and relationships

## Security Considerations
- Authentication: [method]
- Authorization: [RBAC/ABAC]
- Data encryption: [at rest/in transit]

## Deployment

### Build
\`\`\`bash
npm run build
\`\`\`

### Environment Variables
List required environment variables

## Additional Context
Any other information AI coding assistants should know
\`\`\`

## Guidelines:
- Be specific and actionable
- Include actual code examples where helpful
- Reference the project's actual tech stack
- Keep it concise but comprehensive
- Update as the project evolves

## Output Format:
Return a complete AGENTS.md file in Markdown format.`;
