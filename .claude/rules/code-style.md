# Code Style Rules

## General
- Prefer clarity over cleverness — write code a junior dev can read.
- Minimum viable complexity: if three similar lines beat an abstraction, use the three lines.
- Do not add docstrings, type hints, or comments to code you didn't change.
- Only add comments where logic is non-obvious.

## Security
- Never hardcode secrets, API keys, or credentials.
- Validate all user input and external API responses at system boundaries only.
- Avoid shell injection: never build shell commands from unsanitized strings.
- Prefer parameterized queries over string concatenation for SQL.

## Error Handling
- Handle errors at system boundaries (user input, external APIs, file I/O).
- Do not add error handling for scenarios that cannot happen in practice.
- Let unexpected errors propagate — do not silently swallow exceptions.

## File Changes
- Edit existing files rather than creating new ones whenever possible.
- Do not create README or documentation files unless explicitly asked.
- Do not add backwards-compatibility shims for removed code.
