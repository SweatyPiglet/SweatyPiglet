# AI Model Usage Rules

## Default Models (as of 2026)
- **Most capable**: `claude-opus-4-6` — use for complex reasoning, architecture decisions
- **Balanced**: `claude-sonnet-4-6` — default for most coding tasks
- **Fast/cheap**: `claude-haiku-4-5-20251001` — use for high-volume, simple tasks

## When Building AI Features
- Default to the latest Sonnet model unless the task explicitly needs Opus.
- Always import from `anthropic` (Python) or `@anthropic-ai/sdk` (Node).
- Use streaming for responses that users will read in real-time.
- Never hardcode model IDs in user-facing config — use a constant or env var.

## Agent SDK
- Import from `claude_agent_sdk` for multi-agent orchestration.
- Use `--dry-run` / mock modes during development to avoid API costs.
- Log all agent interactions for debugging.
