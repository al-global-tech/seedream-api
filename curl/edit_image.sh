#!/usr/bin/env bash
# Seedream v4 — Edit (Venice): change a picture
#
#   export MARTLLM_API_KEY=...        # make a key at https://martllm.com
#   bash curl/edit_image.sh "Give the fox a small green scarf and add falling leaves" photo.png
#
# Needs curl and jq. Saves edit_image.png and prints what it cost.
set -euo pipefail
API="${MARTLLM_BASE_URL:-https://api.martllm.com/v1}"
: "${MARTLLM_API_KEY:?Set MARTLLM_API_KEY first (make a key at https://martllm.com)}"
AUTH="Authorization: Bearer $MARTLLM_API_KEY"
PROMPT="${1:?Pass the prompt: the change to make}"
IMAGE="${2:?Pass the picture to change: a public https link or a local file}"
# A local file is uploaded once to /v1/files (kept 24 hours) and its id is sent instead.
if [[ "$IMAGE" != https://* ]]; then
  IMAGE=$(curl -sS "$API/files" -H "$AUTH" -F "file=@$IMAGE" | jq -r '.id')
fi

BODY=$(jq -n --arg prompt "$PROMPT" --arg image "$IMAGE" \
  '{model: "bytedance/seedream-v4-edit", prompt: $prompt, input_images: [$image]}')
RES=$(curl -sS "$API/images/edits" -H "$AUTH" -H "Content-Type: application/json" -d "$BODY")
URL=$(jq -r '.data[0].url // error(.error.message // "no picture in the answer")' <<<"$RES")
curl -sSL -o edit_image.png -H "$AUTH" "$URL"   # a link on api.martllm.com: same key
echo "Saved edit_image.png, billed \$$(jq -r '.usage.cost_usd' <<<"$RES")"
