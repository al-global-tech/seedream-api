# Seedream API examples: Python, Node.js and curl

Make illustrations with Seedream 4.5 and change them with Seedream v4 Edit.

<img src="samples/text_to_image.jpg" width="480" alt="Seedream 4.5 sample">

*Made with `text_to_image` below (Seedream 4.5).*

| Picture sent | Result |
| --- | --- |
| <img src="samples/text_to_image.jpg" width="300"> | <img src="samples/edit_image.jpg" width="300"> |

*Made with `edit_image` below (Seedream v4 — Edit (Venice)).*

Every script calls the model through the [MartLLM](https://martllm.com/?ref=github:seedream-api) API: one key and one balance for picture, video, music and text models. Python needs only `requests`; the Node.js scripts use Node 18+ with no packages; the curl scripts need `jq`.

## Quick start

1. Make a key at [martllm.com](https://martllm.com/?ref=github:seedream-api) and add credit.
2. `export MARTLLM_API_KEY=...`
3. Run a script:

```sh
pip install -r requirements.txt
python python/text_to_image.py "A storybook illustration of a red fox sitting in an autumn forest, soft watercolor style" --size 1536x1024
node node/text_to_image.mjs "A storybook illustration of a red fox sitting in an autumn forest, soft watercolor style" --size 1536x1024
bash curl/text_to_image.sh "A storybook illustration of a red fox sitting in an autumn forest, soft watercolor style"
python python/edit_image.py "Give the fox a small green scarf and add falling leaves" --image samples/text_to_image.png
node node/edit_image.mjs "Give the fox a small green scarf and add falling leaves" --image samples/text_to_image.png
bash curl/edit_image.sh "Give the fox a small green scarf and add falling leaves" samples/text_to_image.png
```

## Parameters: `bytedance/seedream-4.5`

| Field | Values | What it does |
| --- | --- | --- |
| `prompt` | text | what should happen in the video |
| `n` | integer | How many pictures |
| `size` | `1024x1024`, `1024x768`, `768x1024`, `1536x1024`, `1024x1536` | Width x height in pixels |

The live list: `curl https://api.martllm.com/v1/models/bytedance/seedream-4.5`. Model page: [Seedream 4.5](https://martllm.com/models/bytedance/seedream-4.5?ref=github:seedream-api).

## Parameters: `bytedance/seedream-v4-edit`

| Field | Values | What it does |
| --- | --- | --- |
| `prompt` | text | the change to make |
| `aspect_ratio` | `1:1`, `3:2`, `16:9`, `21:9`, `9:16`, `2:3`, `3:4`, `4:5` | Shape of the picture |
| `image_url` | string | A picture as an https:// link or a data: URI |
| `input_images` | array | Several pictures (https:// links or data: URIs) |
| `n` | integer | How many pictures |
| `size` | `1024x1024`, `1024x768`, `768x1024`, `1536x1024`, `1024x1536` | Width x height in pixels |

The live list: `curl https://api.martllm.com/v1/models/bytedance/seedream-v4-edit`. Model page: [Seedream v4 — Edit (Venice)](https://martllm.com/models/bytedance/seedream-v4-edit?ref=github:seedream-api).

## Price

Prices change with the settings and over time, so none is written here. Each model page shows the live price, and the quote call returns the exact price of your request without charging:

```sh
curl https://api.martllm.com/v1/quote \
  -H "Authorization: Bearer $MARTLLM_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "bytedance/seedream-4.5", "prompt": "...", "size": "1536x1024"}'
```

## Tips

- Seedream 4.5 takes `size` (for example 1536x1024) instead of a shape.
- The edit model also takes `--aspect-ratio`; leave it out to keep the picture's shape.
- Several `--image` pictures are sent as references, the first one is changed.

## More model examples

Same layout, other models:

- [Nano Banana Pro API](https://github.com/al-global-tech/nano-banana-api)
- [GPT Image 2 API](https://github.com/al-global-tech/gpt-image-api)
- [FLUX.2 API](https://github.com/al-global-tech/flux-api)
- [Grok Imagine API](https://github.com/al-global-tech/grok-imagine-api)
- [Seedance 2.5 API](https://github.com/al-global-tech/seedance-2-5-api)
- [Kling V3 API](https://github.com/al-global-tech/kling-api)
- [Veo 3.1 API](https://github.com/al-global-tech/veo-3-1-api)
- [Wan 2.6 API](https://github.com/al-global-tech/wan-api)
- [Hailuo 2.3 API](https://github.com/al-global-tech/hailuo-api)

API docs: [martllm.com/docs/media](https://martllm.com/docs/media?ref=github:seedream-api).

## License

MIT
