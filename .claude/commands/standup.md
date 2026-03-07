# /standup

Generate a concise standup summary from recent git activity.

Steps:
1. Run `git log --oneline --since="yesterday" --author="$(git config user.name)"` to get recent commits.
2. Run `git status` to see any in-progress work.
3. Format output as:

---
**Yesterday / Recent:**
- <bullet per commit>

**Today / In Progress:**
- <what is currently staged or in progress>

**Blockers:**
- None (or list any noted blockers)
---

Keep each bullet to one line. Focus on the "why" not the "what".

Arguments: $ARGUMENTS (optional — number of days to look back, default 1)
