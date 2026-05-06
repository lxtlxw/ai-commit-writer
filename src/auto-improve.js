#!/usr/bin/env node

/**
 * Auto-improvement script — run by weekly cron to:
 * 1. Check project health
 * 2. Cross-promote between projects
 * 3. Generate changelog suggestions
 * 4. Check for required setup steps
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const PKG = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf-8'));

const EXTENSION_DIR = join(__dirname, '..', '..', '..', 'ai-writer-extension');
const CACHE_DIR = join(__dirname, '..', '.cache');
if (!existsSync(CACHE_DIR)) mkdirSync(CACHE_DIR, { recursive: true });

console.log(`\n🤖 ai-commit-writer v${PKG.version} — 自动维护检查\n`);

// 1. Project health
console.log('📋 项目健康检查...');
const requiredFiles = [
  'README.md', 'LICENSE', 'package.json', 'bin/aic.js',
  '.gitignore', '.github/FUNDING.yml', 'docs/index.html',
  '.github/workflows/publish.yml'
];
let healthOk = true;
for (const f of requiredFiles) {
  const exists = existsSync(join(ROOT, f));
  if (!exists) { console.log(`   ⚠️  缺少: ${f}`); healthOk = false; }
}
if (healthOk) console.log('   ✅ 所有文件完整');

// 2. Check git status
try {
  const status = execSync('git status --short', { encoding: 'utf-8', cwd: ROOT });
  if (status.trim()) {
    console.log(`   📝 有未提交的更改:\n${status}`);
  } else {
    console.log('   ✅ 工作区干净');
  }
} catch { console.log('   ⚠️  无法检查 git 状态'); }

// 3. Cross-promotion check
console.log('\n🔄 交叉推广检查...');
try {
  if (existsSync(EXTENSION_DIR)) {
    const extPkg = JSON.parse(readFileSync(join(EXTENSION_DIR, 'package.json'), 'utf-8'));
    console.log(`   发现 ai-writer-extension v${extPkg.version}`);

    // Check if README links to extension
    const readme = readFileSync(join(ROOT, 'README.md'), 'utf-8');
    if (!readme.includes('ai-writer-extension')) {
      console.log('   ⚠️  README 未引用 Chrome 扩展 — 建议添加交叉推广');
    } else {
      console.log('   ✅ README 已包含交叉推广');
    }
  }
} catch { console.log('   ⚠️  Chrome 扩展目录不可达'); }

// 4. Version check and suggestions
console.log(`\n📦 当前版本: ${PKG.version}`);
console.log('   建议在发布新功能后执行: npm version patch/minor/major\n');

// 5. Check GitHub Pages
console.log('🌐 GitHub Pages:');
console.log('   https://lxtlxw.github.io/ai-commit-writer/');
console.log('   https://lxtlxw.github.io/ai-writer-extension/\n');

// 6. Revenue readiness check
console.log('💰 收入就绪检查:');
const needsUserAction = [];
needsUserAction.push('设置 GitHub Sponsors (github.com/sponsors — 关联 Stripe)');
needsUserAction.push('创建 LemonSqueezy 产品并更新商店 URL');
needsUserAction.push('发布到 Chrome Web Store ($5 注册费)');
needsUserAction.push('发布到 npm (npm publish)');

for (const item of needsUserAction) {
  console.log(`   ⏳ ${item}`);
}

console.log('\n✅ 自动维护检查完成\n');
