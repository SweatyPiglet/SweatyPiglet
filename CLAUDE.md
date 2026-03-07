# CLAUDE.md

This file provides guidance for AI assistants (Claude and others) working with this repository.

## Repository Overview

This is a **GitHub profile repository** — a special GitHub feature where the `README.md` is displayed publicly on the owner's GitHub profile page (`github.com/SweatyPiglet`). It contains no source code, build system, or executable files.

- **Owner**: SweatyPiglet
- **Contact**: kgmaciejny@yahoo.com
- **Purpose**: Public GitHub profile bio/introduction
- **Content type**: Markdown only

## Repository Structure

```
SweatyPiglet/
├── README.md                        # GitHub profile page (displayed publicly)
├── CLAUDE.md                        # This file — AI assistant guidance
├── startup_team.py                  # Multi-agent startup idea evaluator
├── deal_log.json                    # Persisted evaluation results
└── .claude/
    ├── settings.json                # Hooks, permissions, env vars
    ├── commands/
    │   ├── commit.md                # /commit  — smart git commit
    │   ├── push.md                  # /push    — safe branch push
    │   ├── review.md                # /review  — code review
    │   └── standup.md               # /standup — daily summary
    ├── agents/
    │   ├── code-reviewer.md         # Deep security + quality review agent
    │   └── standup-writer.md        # Git-history standup agent
    └── rules/
        ├── git-workflow.md          # Branch, commit, push rules
        ├── code-style.md            # Coding standards and security rules
        └── ai-model-usage.md        # Which Claude model to use and when
```

## Development Workflow

### Making Changes

1. Edit `README.md` directly — this is the only content file.
2. Commit with a clear message describing what was updated.
3. Push to `main` (or the relevant feature branch).

### Branches

- `main` — production branch; contents appear live on the GitHub profile.
- Feature branches (e.g. `claude/...`) — used for drafting changes before merging to `main`.

### Commits

- Keep commit messages short and descriptive (e.g. `Update README with new interests`).
- There is no linter, formatter, or test suite — changes can be committed directly.

## README.md Conventions

- Written in standard GitHub-flavored Markdown.
- Uses emoji bullet points for a friendly, personal tone.
- Sections follow the default GitHub profile template structure:
  - `👋` Introduction / username
  - `👀` Interests
  - `🌱` Currently learning
  - `💞️` Looking to collaborate on
  - `📫` How to reach
  - `⚡` Fun fact
- The HTML comment block at the bottom (`<!-- ... -->`) is boilerplate from GitHub — do not remove it.

## Key Conventions for AI Assistants

- **Do not add code files, package manifests, or build configuration** — this is a documentation-only repo.
- **Preserve the emoji style** when editing the profile README; it matches the owner's chosen format.
- **Keep content concise** — a GitHub profile README should be brief and scannable.
- **No tests, no linting, no CI** — there is nothing to run or validate beyond valid Markdown.
- When creating branches, follow the pattern `claude/<description>-<id>`.

## .claude/ Folder Guide

The `.claude/` directory contains the full Claude Code configuration kit.

### Modular Rules
Load additional rules files as needed. They are referenced here but not auto-loaded unless imported:
- `@.claude/rules/git-workflow.md` — branch/commit/push conventions
- `@.claude/rules/code-style.md` — coding standards and security
- `@.claude/rules/ai-model-usage.md` — model selection guidance

### Custom Slash Commands
| Command | Description |
|---------|-------------|
| `/commit` | Stage and commit with a smart message |
| `/push` | Safely push current branch |
| `/review` | Security + quality code review |
| `/standup` | Generate a daily standup from git history |

### Agents
Subagents live in `.claude/agents/`. Invoke with the Agent tool:
- `code-reviewer` — read-only deep review (no edits)
- `standup-writer` — summarizes git activity into standup format

### Settings
`.claude/settings.json` configures:
- **Hooks**: SessionStart greeting, PostToolUse file-edit reminder, Stop git-check
- **Permissions**: Allowlist for common dev commands; block dangerous rm patterns
- **Env**: `CLAUDE_PROJECT` set to repo name

## Quick Reference: Claude Models (2026)

| Use Case | Model |
|----------|-------|
| Complex reasoning | `claude-opus-4-6` |
| General coding (default) | `claude-sonnet-4-6` |
| Fast / high-volume | `claude-haiku-4-5-20251001` |
