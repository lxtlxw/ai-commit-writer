# ai-commit-writer 🤖

**AI-powered git commit message generator**

Analyze staged changes → Write meaningful conventional commits → Done.

```bash
npx ai-commit-writer
```

🌐 **Website:** https://lxtlxw.github.io/ai-commit-writer/

## Why?

Most developers write bad commit messages. This tool analyzes your actual code changes and writes clear, conventional, meaningful commit messages so you don't have to.

## Quick Start

```bash
# One-time: configure your API key
npx ai-commit-writer --config

# Generate a commit message for staged changes
git add .
npx ai-commit-writer
```

## Features

| Feature | Free | Sponsor/Pro |
|---------|------|-------------|
| Daily commits | 5/day | Unlimited |
| Conventional Commits | ✅ | ✅ |
| Branch-aware messages | ✅ | ✅ |
| Multi-line commit bodies | ✅ | ✅ |
| `--push` auto push | ❌ | ✅ |
| Custom commit templates | ❌ | ✅ |
| Team style guides | ❌ | ✅ |

## Install

```bash
# Run directly (no install needed)
npx ai-commit-writer

# Or install globally
npm install -g ai-commit-writer
aic --config
aic
```

## Usage

```bash
# Configure API key (first time)
aic --config

# Stage your changes as usual
git add .

# Generate and review a commit message
aic

# Generate, commit, and push
aic --push

# See version
aic --version
```

## How it works

1. Reads your staged `git diff`
2. Analyzes changed files, functions, and patterns
3. Considers your branch name and recent commit style
4. Generates a [Conventional Commit](https://www.conventionalcommits.org/) message
5. Lets you review, edit, or accept

## API Key

This tool uses Claude API. Get your key at https://console.anthropic.com/

## Sponsors

If this tool saves you time, consider sponsoring:

👉 [GitHub Sponsors](https://github.com/sponsors/lxtlxw)

Your sponsorship keeps the project alive and unlocks unlimited daily usage.

## License

MIT
