#!/usr/bin/env bash
# Seedream 4.5: make a picture
#
#   export MARTLLM_API_KEY=...        # make a key at https://martllm.com
#   bash curl/text_to_image.sh "A storybook illustration of a red fox sitting in an autumn forest, soft watercolor style"
#
# Needs curl and jq. Saves text_to_image.png and prints what it cost.
set -euo pipefail
API="${MARTLLM_BASE_URL:-https://api.martllm.com/v1}"
: "${MARTLLM_API_KEY:?Set MARTLLM_API_KEY first (make a key at https://martllm.com)}"
AUTH="Authorization: Bearer $MARTLLM_API_KEY"
PROMPT="${1:?Pass the prompt: what the picture should show}"

BODY=$(jq -n --arg prompt "$PROMPT" --arg size "1536x1024" \
  '{model: "bytedance/seedream-4.5", prompt: $prompt, size: $size}')
RES=$(curl -sS "$API/images/generations" -H "$AUTH" -H "Content-Type: application/json" -d "$BODY")
URL=$(jq -r '.data[0].url // error(.error.message // "no picture in the answer")' <<<"$RES")
curl -sSL -o text_to_image.png -H "$AUTH" "$URL"   # a link on api.martllm.com: same key
echo "Saved text_to_image.png, billed \$$(jq -r '.usage.cost_usd' <<<"$RES")"
