# /review

Review the current git diff (staged + unstaged) or a specific file for quality, security, and correctness.

Steps:
1. If $ARGUMENTS is a file path, read that file. Otherwise run `git diff HEAD` to get all changes.
2. Check for:
   - Logic errors or off-by-one bugs
   - Security issues (injection, hardcoded secrets, unsafe deserialization)
   - Missing error handling at system boundaries
   - Code that is more complex than necessary
   - Anything that would fail silently
3. Report findings grouped by severity: 🔴 Critical, 🟡 Warning, 🟢 Suggestion.
4. Offer to fix any critical or warning issues immediately.

Arguments: $ARGUMENTS (optional — file path or PR number to focus the review)
