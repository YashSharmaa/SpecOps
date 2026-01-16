#!/usr/bin/env node

/**
 * Verify the build is complete and all files are present
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying SpecOrchestrator Enterprise build...\n');

const REQUIRED_FILES = {
  'Root Configuration': [
    'package.json',
    'pnpm-workspace.yaml',
    'turbo.json',
    'tsconfig.json',
    '.eslintrc.js',
    '.prettierrc',
    '.gitignore',
    'README.md',
  ],
  'Web Application': [
    'apps/web/package.json',
    'apps/web/next.config.js',
    'apps/web/middleware.ts',
    'apps/web/app/layout.tsx',
    'apps/web/app/page.tsx',
    'apps/web/app/globals.css',
  ],
  'WebSocket Server': [
    'apps/ws-server/package.json',
    'apps/ws-server/Dockerfile',
    'apps/ws-server/fly.toml',
    'apps/ws-server/src/index.ts',
  ],
  'Database Package': [
    'packages/database/package.json',
    'packages/database/supabase/migrations/20250101000000_initial_schema.sql',
    'packages/database/src/client.ts',
    'packages/database/src/types.ts',
  ],
  'AI Agents Package': [
    'packages/ai-agents/package.json',
    'packages/ai-agents/src/agents/requirements-assistant.ts',
    'packages/ai-agents/src/agents/architecture-agent.ts',
    'packages/ai-agents/src/orchestration/multi-agent-workflow.ts',
  ],
  'Collaboration Package': [
    'packages/collaboration/package.json',
    'packages/collaboration/src/hooks/use-collaboration.ts',
  ],
  'Shared Package': [
    'packages/shared/package.json',
    'packages/shared/src/errors.ts',
    'packages/shared/src/validators.ts',
  ],
};

let allPresent = true;
let totalFiles = 0;
let presentFiles = 0;

for (const [category, files] of Object.entries(REQUIRED_FILES)) {
  console.log(`\n📁 ${category}:`);

  for (const file of files) {
    totalFiles++;
    const filePath = path.join(process.cwd(), file);

    if (fs.existsSync(filePath)) {
      console.log(`  ✅ ${file}`);
      presentFiles++;
    } else {
      console.log(`  ❌ ${file} - MISSING!`);
      allPresent = false;
    }
  }
}

console.log(`\n${'='.repeat(60)}`);
console.log(`📊 Verification Results:`);
console.log(`   Total Required Files: ${totalFiles}`);
console.log(`   Present: ${presentFiles}`);
console.log(`   Missing: ${totalFiles - presentFiles}`);
console.log(`   Completion: ${Math.round((presentFiles / totalFiles) * 100)}%`);
console.log(`${'='.repeat(60)}\n`);

if (allPresent) {
  console.log('🎉 BUILD VERIFICATION PASSED!\n');
  console.log('All required files are present. The build is complete.\n');
  console.log('Next steps:');
  console.log('1. Configure environment: pnpm validate:env');
  console.log('2. Deploy database: pnpm db:push');
  console.log('3. Run development: pnpm dev');
  console.log('4. Open http://localhost:3000\n');
  process.exit(0);
} else {
  console.log('⚠️  BUILD VERIFICATION FAILED!\n');
  console.log('Some required files are missing. Please check the output above.\n');
  process.exit(1);
}
