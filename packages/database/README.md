# @specorchestrator/database

Database package for SpecOrchestrator Enterprise.

## Structure

- `supabase/migrations/` - SQL migration files
- `supabase/config.toml` - Supabase configuration
- `src/client.ts` - Supabase client factory functions
- `src/types.ts` - TypeScript type definitions

## Usage

```typescript
import { createBrowserClient, createServerClient, createServiceClient } from '@specorchestrator/database';

// In client components
const supabase = createBrowserClient();

// In server components
const supabase = createServerClient();

// For admin operations
const supabase = createServiceClient();
```

## Local Development

1. Install Supabase CLI:
```bash
pnpm install -g supabase
```

2. Initialize Supabase locally:
```bash
supabase init
```

3. Start local Supabase:
```bash
supabase start
```

4. Apply migrations:
```bash
supabase db reset
```

5. Generate types:
```bash
supabase gen types typescript --local > src/types-generated.ts
```

## Production Deployment

1. Link to your Supabase project:
```bash
supabase link --project-ref your-project-ref
```

2. Push migrations:
```bash
supabase db push
```

3. Generate production types:
```bash
supabase gen types typescript --project-ref your-project-ref > src/types-generated.ts
```

## Schema Overview

### Core Tables
- `organizations` - Multi-tenant root entities
- `users` - User profiles (synced from Clerk)
- `workspaces` - Projects within organizations
- `workspace_members` - User-workspace-role mappings

### Document Tables
- `documents` - Specification documents
- `document_ydoc_state` - Y.js CRDT state for collaboration
- `document_versions` - Version snapshots
- `comments` - Threaded comments
- `traceability_links` - Cross-document dependencies

### AI Tables
- `ai_sessions` - Requirements elicitation sessions
- `ai_messages` - Chat messages
- `ai_generations` - AI output tracking
- `agent_configs` - Per-organization agent configurations
- `document_embeddings` - Vector embeddings for semantic search

### Integration Tables
- `github_connections` - GitHub repository links
- `jira_connections` - Jira project links
- `exports` - Export job history

### Change Management
- `pending_changes` - Cross-document update proposals
- `notifications` - User notifications
- `audit_logs` - Compliance audit trail
