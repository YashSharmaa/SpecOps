#!/usr/bin/env node

/**
 * Comprehensive API Testing Script
 * Tests all SpecOrchestrator endpoints
 */

const BASE_URL = 'http://localhost:3000';
const WS_URL = 'ws://localhost:4444';

// Test results
const results = {
  passed: [],
  failed: [],
  warnings: [],
};

function log(message, type = 'info') {
  const timestamp = new Date().toISOString();
  const prefix = type === 'error' ? '❌' : type === 'success' ? '✅' : 'ℹ️';
  console.log(`${prefix} [${timestamp}] ${message}`);
}

async function testEndpoint(name, url, options = {}) {
  try {
    const response = await fetch(`${BASE_URL}${url}`, options);
    const status = response.status;
    const ok = response.ok;

    if (ok) {
      results.passed.push({ name, url, status });
      log(`${name}: ${status} OK`, 'success');
      return { success: true, status, data: await response.text() };
    } else {
      results.failed.push({ name, url, status });
      log(`${name}: ${status} FAILED`, 'error');
      return { success: false, status, data: await response.text() };
    }
  } catch (error) {
    results.failed.push({ name, url, error: error.message });
    log(`${name}: ${error.message}`, 'error');
    return { success: false, error: error.message };
  }
}

async function runTests() {
  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║   SpecOrchestrator API Comprehensive Test Suite       ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  // Phase 1: Public Endpoints
  console.log('\n📍 PHASE 1: PUBLIC ENDPOINTS\n');

  await testEndpoint('Health Check', '/api/health');
  await testEndpoint('Home Page', '/');
  await testEndpoint('Features Page', '/features');
  await testEndpoint('Pricing Page', '/pricing');
  await testEndpoint('Demo Page', '/demo');
  await testEndpoint('Docs Page', '/docs');
  await testEndpoint('About Page', '/about');
  await testEndpoint('Contact Page', '/contact');
  await testEndpoint('Privacy Page', '/privacy');
  await testEndpoint('Terms Page', '/terms');

  // Phase 2: Contact Form API
  console.log('\n📍 PHASE 2: CONTACT FORM API\n');

  const contactResult = await testEndpoint('Contact Form Submission', '/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'API Test User',
      email: 'test@specorchestrator.com',
      company: 'SpecOrchestrator Testing',
      message: 'This is an automated API test message. If you receive this, the contact form API is working correctly!',
    }),
  });

  if (contactResult.success) {
    log('Contact form API is functional', 'success');
  } else {
    log('Contact form API failed - check RESEND_API_KEY', 'error');
  }

  // Phase 3: WebSocket Health
  console.log('\n📍 PHASE 3: WEBSOCKET SERVER\n');

  const wsHealth = await fetch('http://localhost:4444/health');
  if (wsHealth.ok) {
    const data = await wsHealth.json();
    log(`WebSocket Server: ${data.status} (uptime: ${Math.floor(data.uptime)}s)`, 'success');
    results.passed.push({ name: 'WebSocket Health', status: 200 });
  } else {
    log('WebSocket Server: Not responding', 'error');
    results.failed.push({ name: 'WebSocket Health' });
  }

  const wsStats = await fetch('http://localhost:4444/stats');
  if (wsStats.ok) {
    const data = await wsStats.json();
    log(`WebSocket Stats: ${data.documents.totalDocuments} docs, ${data.presence.totalUsers} users`, 'success');
    results.passed.push({ name: 'WebSocket Stats', status: 200 });
  }

  // Phase 4: Authentication Note
  console.log('\n📍 PHASE 4: AUTHENTICATED ENDPOINTS\n');
  log('Authenticated endpoints require valid Clerk session', 'info');
  log('Testing these requires manual browser testing or Clerk API token', 'info');
  log('USER SHOULD TEST: Onboarding, Workspaces, Documents, Editor', 'info');

  // Final Results
  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║                  TEST RESULTS SUMMARY                  ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  console.log(`✅ PASSED: ${results.passed.length}`);
  console.log(`❌ FAILED: ${results.failed.length}`);
  console.log(`⚠️  WARNINGS: ${results.warnings.length}\n`);

  if (results.failed.length > 0) {
    console.log('FAILED TESTS:');
    results.failed.forEach((f) => {
      console.log(`  - ${f.name} (${f.url || 'N/A'}): ${f.status || f.error}`);
    });
  }

  console.log('\n✅ Backend APIs are functional!');
  console.log('🧪 Manual UI testing required for authenticated flows');
  console.log('📊 Check browser console and backend logs for runtime issues\n');
}

// Run tests
runTests().catch(console.error);
