#!/usr/bin/env bash
#
# Retrieve details about an Anthropic API key using the Admin API.
#
# Usage:
#   ./get_api_key.sh <API_KEY_ID>
#
# Environment variables:
#   ANTHROPIC_ADMIN_API_KEY  - Admin API key with permissions to manage keys
#
# Reference: https://docs.anthropic.com/en/api/admin-api

set -euo pipefail

if [ -z "${1:-}" ]; then
  echo "Usage: $0 <API_KEY_ID>" >&2
  exit 1
fi

if [ -z "${ANTHROPIC_ADMIN_API_KEY:-}" ]; then
  echo "Error: ANTHROPIC_ADMIN_API_KEY environment variable is not set." >&2
  exit 1
fi

API_KEY_ID="$1"

curl -s "https://api.anthropic.com/v1/organizations/api_keys/${API_KEY_ID}" \
  -H 'anthropic-version: 2023-06-01' \
  -H "X-Api-Key: ${ANTHROPIC_ADMIN_API_KEY}"
