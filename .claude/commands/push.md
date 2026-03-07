# /push

Push the current branch to the remote origin safely.

Steps:
1. Run `git status` — abort if there are uncommitted changes (offer to commit first).
2. Run `git log origin/<branch>..HEAD --oneline` to preview what will be pushed.
3. Confirm the target branch is NOT `main` or `master` unless the user explicitly asked.
4. Run `git push -u origin <current-branch>`.
5. If push fails due to network error, retry up to 4 times with exponential backoff (2s, 4s, 8s, 16s).
6. Report the remote URL and pushed commits on success.

Arguments: $ARGUMENTS (optional — branch name override)
