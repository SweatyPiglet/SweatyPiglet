# Git Workflow Rules

## Branching
- Feature branches must follow the pattern: `claude/<description>-<id>`
- Never push directly to `main` or `master` without explicit user confirmation.
- Always develop on the designated feature branch.

## Committing
- Stage specific files — never `git add -A` blindly.
- Write imperative, present-tense commit messages: "Fix bug" not "Fixed bug".
- Append the session URL to every commit message.
- Do not skip pre-commit hooks (`--no-verify` is forbidden unless user explicitly asks).

## Pushing
- Always use `git push -u origin <branch>`.
- On network failure, retry up to 4 times with exponential backoff: 2s → 4s → 8s → 16s.
- Confirm before force-pushing.

## Safety
- Never run `git reset --hard` or `git clean -f` without explicit user approval.
- If you find unexpected files or branches, investigate before deleting.
- Treat merge conflicts by resolving them, not discarding changes.
