#!/usr/bin/env node

/**
 * Setup Verification Script
 * 
 * This script verifies that your environment is correctly configured
 * and all required services are accessible.
 * 
 * Usage: node scripts/verify-setup.js
 */

const fs = require('fs');
const path = require('path');

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function checkEnvFile() {
  log('\n📄 Checking environment file...', colors.blue);
  
  const envPath = path.join(__dirname, '..', '.env.local');
  if (!fs.existsSync(envPath)) {
    log('❌ .env.local file not found!', colors.red);
    log('   Create it by copying .env.example', colors.yellow);
    return false;
  }
  
  log('✅ .env.local file exists', colors.green);
  return true;
}

function checkEnvVariables() {
  log('\n🔑 Checking environment variables...', colors.blue);
  
  // Load .env.local
  const envPath = path.join(__dirname, '..', '.env.local');
  const envContent = fs.readFileSync(envPath, 'utf8');
  
  const requiredVars = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'GEMINI_API_KEY',
  ];
  
  const optionalVars = [
    'VALUATION_COST_COINS',
    'COMBINER_COST_COINS',
  ];
  
  let allRequired = true;
  
  for (const varName of requiredVars) {
    const regex = new RegExp(`${varName}=(.+)`);
    const match = envContent.match(regex);
    
    if (!match || !match[1] || match[1].startsWith('your_')) {
      log(`❌ ${varName} is not set or has placeholder value`, colors.red);
      allRequired = false;
    } else {
      log(`✅ ${varName} is set`, colors.green);
    }
  }
  
  for (const varName of optionalVars) {
    const regex = new RegExp(`${varName}=(.+)`);
    const match = envContent.match(regex);
    
    if (!match || !match[1]) {
      log(`⚠️  ${varName} is not set (will use default)`, colors.yellow);
    } else {
      log(`✅ ${varName} is set`, colors.green);
    }
  }
  
  return allRequired;
}

function checkDependencies() {
  log('\n📦 Checking dependencies...', colors.blue);
  
  const packageJsonPath = path.join(__dirname, '..', 'package.json');
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  
  const nodeModulesPath = path.join(__dirname, '..', 'node_modules');
  if (!fs.existsSync(nodeModulesPath)) {
    log('❌ node_modules not found', colors.red);
    log('   Run: npm install', colors.yellow);
    return false;
  }
  
  const requiredDeps = [
    '@google/generative-ai',
    '@supabase/supabase-js',
    'next',
    'react',
    'psl',
    'punycode',
    'zod',
  ];
  
  let allInstalled = true;
  for (const dep of requiredDeps) {
    const depPath = path.join(nodeModulesPath, dep);
    if (!fs.existsSync(depPath)) {
      log(`❌ ${dep} is not installed`, colors.red);
      allInstalled = false;
    } else {
      log(`✅ ${dep} is installed`, colors.green);
    }
  }
  
  return allInstalled;
}

function checkFileStructure() {
  log('\n📁 Checking file structure...', colors.blue);
  
  const requiredPaths = [
    'app/page.tsx',
    'app/layout.tsx',
    'app/api/valuations/route.ts',
    'app/api/combiner/route.ts',
    'app/dashboard/page.tsx',
    'lib/supabase/client.ts',
    'lib/supabase/server.ts',
    'lib/utils/domain.ts',
    'lib/utils/gemini.ts',
    'components/Navigation.tsx',
    'components/DomainEvaluator.tsx',
    'supabase/migrations/001_initial_schema.sql',
    'supabase/migrations/002_rls_policies.sql',
    'supabase/migrations/003_functions.sql',
  ];
  
  let allExist = true;
  for (const filePath of requiredPaths) {
    const fullPath = path.join(__dirname, '..', filePath);
    if (!fs.existsSync(fullPath)) {
      log(`❌ ${filePath} not found`, colors.red);
      allExist = false;
    }
  }
  
  if (allExist) {
    log(`✅ All required files exist (${requiredPaths.length} files checked)`, colors.green);
  }
  
  return allExist;
}

async function testSupabaseConnection() {
  log('\n🗄️  Testing Supabase connection...', colors.blue);
  
  try {
    // Load environment variables from .env.local
    const envPath = path.join(__dirname, '..', '.env.local');
    const envContent = fs.readFileSync(envPath, 'utf8');
    
    const urlMatch = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.+)/);
    const keyMatch = envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.+)/);
    
    if (!urlMatch || !keyMatch) {
      log('❌ Could not read Supabase credentials', colors.red);
      return false;
    }
    
    const url = urlMatch[1].trim();
    const key = keyMatch[1].trim();
    
    if (url.startsWith('your_') || key.startsWith('your_')) {
      log('⚠️  Supabase credentials are placeholder values', colors.yellow);
      return false;
    }
    
    // Basic URL validation
    try {
      new URL(url);
      log('✅ Supabase URL format is valid', colors.green);
    } catch {
      log('❌ Supabase URL format is invalid', colors.red);
      return false;
    }
    
    // Check key format (JWT)
    if (!key.startsWith('eyJ')) {
      log('❌ Supabase key format appears invalid', colors.red);
      return false;
    }
    
    log('✅ Supabase credentials format looks valid', colors.green);
    log('   (Full connection test requires runtime)', colors.yellow);
    return true;
    
  } catch (error) {
    log(`❌ Error: ${error.message}`, colors.red);
    return false;
  }
}

async function testGeminiAPI() {
  log('\n🤖 Testing Gemini API key...', colors.blue);
  
  try {
    const envPath = path.join(__dirname, '..', '.env.local');
    const envContent = fs.readFileSync(envPath, 'utf8');
    
    const keyMatch = envContent.match(/GEMINI_API_KEY=(.+)/);
    
    if (!keyMatch) {
      log('❌ GEMINI_API_KEY not found in .env.local', colors.red);
      return false;
    }
    
    const key = keyMatch[1].trim();
    
    if (key.startsWith('your_')) {
      log('⚠️  Gemini API key is placeholder value', colors.yellow);
      return false;
    }
    
    // Check key format
    if (!key.startsWith('AIza')) {
      log('⚠️  Gemini API key format may be invalid', colors.yellow);
      log('   Keys typically start with "AIza"', colors.yellow);
      return false;
    }
    
    log('✅ Gemini API key format looks valid', colors.green);
    log('   (Full API test requires runtime)', colors.yellow);
    return true;
    
  } catch (error) {
    log(`❌ Error: ${error.message}`, colors.red);
    return false;
  }
}

function printSummary(results) {
  log('\n' + '='.repeat(50), colors.bright);
  log('📊 VERIFICATION SUMMARY', colors.bright);
  log('='.repeat(50), colors.bright);
  
  const passed = results.filter(r => r.passed).length;
  const total = results.length;
  
  for (const result of results) {
    const icon = result.passed ? '✅' : '❌';
    const color = result.passed ? colors.green : colors.red;
    log(`${icon} ${result.name}`, color);
  }
  
  log('\n' + '='.repeat(50), colors.bright);
  log(`Score: ${passed}/${total} checks passed`, passed === total ? colors.green : colors.yellow);
  log('='.repeat(50) + '\n', colors.bright);
  
  if (passed === total) {
    log('🎉 All checks passed! Your setup is ready.', colors.green);
    log('   Next steps:', colors.blue);
    log('   1. Run: npm run dev', colors.reset);
    log('   2. Open: http://localhost:3000', colors.reset);
    log('   3. Create a test account', colors.reset);
    log('   4. Follow SETUP_GUIDE.md for database setup\n', colors.reset);
  } else {
    log('⚠️  Some checks failed. Please fix the issues above.', colors.yellow);
    log('   Refer to SETUP_GUIDE.md for detailed instructions.\n', colors.reset);
  }
}

async function main() {
  log('\n' + '='.repeat(50), colors.bright);
  log('🔍 DOMAIN VALUATION SAAS - SETUP VERIFICATION', colors.bright);
  log('='.repeat(50) + '\n', colors.bright);
  
  const results = [
    { name: 'Environment file exists', passed: checkEnvFile() },
    { name: 'Environment variables configured', passed: checkEnvVariables() },
    { name: 'Dependencies installed', passed: checkDependencies() },
    { name: 'File structure complete', passed: checkFileStructure() },
    { name: 'Supabase credentials valid', passed: await testSupabaseConnection() },
    { name: 'Gemini API key valid', passed: await testGeminiAPI() },
  ];
  
  printSummary(results);
  
  const allPassed = results.every(r => r.passed);
  process.exit(allPassed ? 0 : 1);
}

// Run the verification
main().catch(error => {
  log(`\n❌ Fatal error: ${error.message}`, colors.red);
  process.exit(1);
});
