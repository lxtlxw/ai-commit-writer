#!/usr/bin/env node

/**
 * ai-commit-writer — AI-powered git commit message generator
 *
 * Usage:
 *   aic            Generate commit message for staged changes
 *   aic --push     Generate and commit + push
 *   aic --config   Configure API key
 *
 * Money model:
 *   Free:      5 commits/day, basic messages
 *   Sponsor:   unlimited, full features
 *   License:   $19 one-time, unlocks pro forever
 */

import { execSync } from 'child_process';
import { createInterface } from 'readline';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { homedir } from 'os';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONFIG_DIR = join(homedir(), '.config', 'ai-commit-writer');
const CONFIG_FILE = join(CONFIG_DIR, 'config.json');
const STATE_FILE = join(CONFIG_DIR, 'state.json');

// ====== Config helpers ======
function loadConfig() {
  if (!existsSync(CONFIG_FILE)) return { apiKey: '', licenseKey: '' };
  return JSON.parse(readFileSync(CONFIG_FILE, 'utf-8'));
}

function saveConfig(config) {
  if (!existsSync(CONFIG_DIR)) mkdirSync(CONFIG_DIR, { recursive: true });
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

function loadState() {
  if (!existsSync(STATE_FILE)) return { today: '', count: 0, totalCommits: 0 };
  return JSON.parse(readFileSync(STATE_FILE, 'utf-8'));
}

function saveState(state) {
  if (!existsSync(CONFIG_DIR)) mkdirSync(CONFIG_DIR, { recursive: true });
  writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

function isPro(config) {
  return !!config.licenseKey;
}

function getDailyUsage() {
  const state = loadState();
  const today = new Date().toISOString().split('T')[0];
  if (state.today !== today) {
    state.today = today;
    state.count = 0;
    saveState(state);
  }
  return state.count;
}

function incrementUsage() {
  const state = loadState();
  const today = new Date().toISOString().split('T')[0];
  if (state.today !== today) {
    state.today = today;
    state.count = 0;
  }
  state.count++;
  state.totalCommits = (state.totalCommits || 0) + 1;
  saveState(state);
  return state.count;
}

// ====== Git helpers ======
function getStagedDiff() {
  try {
    const diff = execSync('git diff --cached --unified=3', { encoding: 'utf-8', maxBuffer: 50 * 1024 * 1024 });
    if (!diff.trim()) {
      const status = execSync('git status --short', { encoding: 'utf-8' });
      if (status.trim()) {
        console.log('\n⚠️  有未暂存的更改。先用 git add 暂存文件：');
        console.log('   git add .\n');
      } else {
        console.log('\n⚠️  没有检测到更改。请先修改文件再运行。\n');
      }
      return null;
    }
    return diff.slice(0, 30000); // limit to 30k chars
  } catch (e) {
    if (e.message.includes('not a git repository')) {
      console.log('\n⚠️  当前目录不是 Git 仓库。\n');
    } else {
      console.log('\n⚠️  获取 diff 失败：' + e.message.split('\n')[0] + '\n');
    }
    return null;
  }
}

function getRecentCommits() {
  try {
    const log = execSync('git log --oneline -5', { encoding: 'utf-8' });
    return log || '';
  } catch { return ''; }
}

function getBranchName() {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf-8' }).trim();
  } catch { return ''; }
}

// ====== AI Commit generation ======
async function generateCommitMessage(diff, config) {
  const apiKey = config.apiKey;
  if (!apiKey) return null;

  const branch = getBranchName();
  const recent = getRecentCommits();
  const truncDiff = diff.slice(0, 15000);

  const prompt = `你是一个专业的 Git 提交信息生成器。

要求：
1. 分析以下代码 diff
2. 用 Conventional Commits 格式生成提交信息
3. 标题不超过 72 字符
4. 正文说明改动的"原因"而非"内容"
5. 用中文写正文，英文写标题 type
6. 适当使用 scope

当前分支：${branch}
最近提交（供参考风格）：${recent}

Diff:
${truncDiff}

请直接输出提交信息，不要解释。格式：
<type>(<scope>): <简短描述>

<详细说明>`;

  try {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    if (!resp.ok) {
      const err = await resp.text();
      console.log('\n❌ API 请求失败：' + resp.status);
      console.log('   ' + err.slice(0, 200) + '\n');
      return null;
    }

    const data = await resp.json();
    return data.content[0].text.trim();
  } catch (e) {
    console.log('\n❌ 网络错误：' + e.message + '\n');
    return null;
  }
}

// ====== Interactive prompt ======
function ask(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => rl.question(question, answer => { rl.close(); resolve(answer); }));
}

// ====== Main ======
async function main() {
  const args = process.argv.slice(2);
  const config = loadConfig();

  // --config: set API key
  if (args.includes('--config')) {
    console.log('\n🔧 ai-commit-writer 配置\n');
    const key = await ask('请输入你的 Claude API Key (sk-ant-...): ');
    if (key.trim()) {
      config.apiKey = key.trim();
      saveConfig(config);
      console.log('✅ API Key 已保存\n');
    }
    const license = await ask('输入 Pro 许可证密钥（没有直接回车）: ');
    if (license.trim()) {
      config.licenseKey = license.trim();
      saveConfig(config);
      console.log('✅ 许可证已激活\n');
    }
    return;
  }

  // --version
  if (args.includes('--version') || args.includes('-v')) {
    const pkg = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf-8'));
    console.log('ai-commit-writer v' + pkg.version);
    return;
  }

  // Check API Key
  if (!config.apiKey) {
    console.log('\n❌ 未配置 API Key。运行以下命令配置：');
    console.log('   aic --config\n');
    return;
  }

  // Check daily limit for free users
  if (!isPro(config)) {
    const used = getDailyUsage();
    if (used >= 5) {
      console.log('\n⚠️  免费版每日限制 5 次。');
      console.log('   赞助项目后解锁无限使用：');
      console.log('   https://github.com/sponsors/lxtlxw\n');
      return;
    }
  }

  // Get staged diff
  console.log('\n📦 分析暂存区更改...');
  const diff = getStagedDiff();
  if (!diff) return;

  const filesChanged = execSync('git diff --cached --stat', { encoding: 'utf-8' }).trim();
  console.log(`\n📄 变更文件：\n${filesChanged}\n`);

  // Generate
  console.log('🤖 AI 正在生成提交信息...\n');
  const message = await generateCommitMessage(diff, config);
  if (!message) return;

  console.log('─'.repeat(50));
  console.log(message);
  console.log('─'.repeat(50));

  // Ask user
  const action = await ask('\n操作？[y=提交, e=编辑, n=取消] (Y/e/n): ');

  if (action.toLowerCase() === 'e') {
    // Write to temp file and open editor
    const tmpFile = join(CONFIG_DIR, 'COMMIT_EDITMSG');
    if (!existsSync(CONFIG_DIR)) mkdirSync(CONFIG_DIR, { recursive: true });
    writeFileSync(tmpFile, message);
    const editor = process.env.EDITOR || 'vim';
    execSync(`${editor} ${tmpFile}`, { stdio: 'inherit', cwd: process.cwd() });
    const edited = readFileSync(tmpFile, 'utf-8').trim();
    if (edited) {
      execSync(`git commit -m "${edited.replace(/"/g, '\\"')}"`, { stdio: 'inherit' });
      incrementUsage();
      console.log('\n✅ 已提交（编辑后）\n');
    }
  } else if (action.toLowerCase() !== 'n') {
    execSync(`git commit -m "${message.replace(/"/g, '\\"')}"`, { stdio: 'inherit' });
    incrementUsage();
    console.log('\n✅ 已提交\n');

    if (args.includes('--push')) {
      console.log('📤 推送到远程...');
      execSync('git push', { stdio: 'inherit' });
      console.log('✅ 已推送\n');
    }

    // Show usage
    const state = loadState();
    if (!isPro(config)) {
      console.log(`📊 今日已用：${state.count}/5 次（免费版）\n`);
    } else {
      console.log(`📊 总计已生成 ${state.totalCommits} 条提交信息\n`);
    }
  } else {
    console.log('已取消\n');
  }
}

main().catch(e => {
  console.error('错误：' + e.message);
  process.exit(1);
});
