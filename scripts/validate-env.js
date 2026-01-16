#!/usr/bin/env node

/**
 * Validate environment variables are set correctly
 */

const fs = require('fs');
const path = require('path');

const REQUIRED_ENV_VARS = {
  web: {
    file: 'apps/web/.env.local',
    vars: [
      'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY',
      'CLERK_SECRET_KEY',
      'NEXT_PUBLIC_SUPABASE_URL',
      'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      'SUPABASE_SERVICE_ROLE_KEY',
      'OPENAI_API_KEY',
    ],
  },
  ws: {
    file: 'apps/ws-server/.env',
    vars: [
      'SUPABASE_URL',
      'SUPABASE_SERVICE_ROLE_KEY',
      'CLERK_SECRET_KEY',
    ],
  },
};

function validateEnvFile(config) {
  const filePath = path.join(process.cwd(), config.file);

  if (!fs.existsSync(filePath)) {
    console.error(`❌ ${config.file} not found!`);
    console.log(`   Create it by copying the .env.example file:`);
    console.log(`   cp ${config.file.replace('.env.local', '.env.example').replace('.env', '.env.example')} ${config.file}`);
    return false;
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const envVars = {};

  lines.forEach((line) => {
    const match = line.match(/^([A-Z_]+)=(.+)$/);
    if (match) {
      envVars[match[1]] = match[2];
    }
  });

  let allValid = true;

  config.vars.forEach((varName) => {
    if (!envVars[varName] || envVars[varName].includes('your_') || envVars[varName].includes('xxx')) {
      console.error(`❌ ${varName} not configured in ${config.file}`);
      allValid = false;
    }
  });

  return allValid;
}

console.log('🔍 Validating environment configuration...\n');

let allValid = true;

// Check web app .env
console.log('Checking apps/web/.env.local...');
if (validateEnvFile(REQUIRED_ENV_VARS.web)) {
  console.log('✅ Web app environment configured correctly\n');
} else {
  allValid = false;
  console.log('');
}

// Check WebSocket server .env
console.log('Checking apps/ws-server/.env...');
if (validateEnvFile(REQUIRED_ENV_VARS.ws)) {
  console.log('✅ WebSocket server environment configured correctly\n');
} else {
  allValid = false;
  console.log('');
}

if (allValid) {
  console.log('🎉 All environment variables are configured!\n');
  console.log('Next steps:');
  console.log('1. Deploy database: pnpm db:push');
  console.log('2. Start development: pnpm dev');
  console.log('3. Open http://localhost:3000\n');
  process.exit(0);
} else {
  console.log('⚠️  Please configure the missing environment variables.\n');
  console.log('See SETUP.md for detailed instructions.\n');
  process.exit(1);
}
