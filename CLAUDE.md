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
├── README.md      # GitHub profile page content (displayed publicly)
└── CLAUDE.md      # This file — AI assistant guidance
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
