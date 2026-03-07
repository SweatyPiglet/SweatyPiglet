# /commit

Stage all modified and untracked files, then write a clear git commit message and commit.

Steps:
1. Run `git status` to see what has changed.
2. Run `git diff` to understand the nature of the changes.
3. Stage relevant files with `git add <files>` (never use `git add -A` blindly — skip secrets, logs, and generated files).
4. Write a concise, imperative commit message (e.g. "Add dry-run mode to startup_team.py").
5. Commit using a heredoc so the message is formatted correctly.
6. Report the commit hash and message to the user.

Arguments: $ARGUMENTS (optional — used as the commit message or hint if provided)
