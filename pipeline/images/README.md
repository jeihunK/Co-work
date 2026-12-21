# Episode scene images

From the repository root, use Python 3.10+ with Pillow:

```sh
python -m pip install -r pipeline/images/requirements.txt
python -m pipeline.images samples/ep01-demo/episode.json --output-dir build/ep01
python -m unittest discover -s tests -p test_scene_images.py -v
```

The demo already ships three numbered PNGs under its own `images/`; the command
above regenerates them into `build/ep01/images/`. With no output override, paths
are relative to the manifest. Existing files are protected unless you pass
`--overwrite`. The input manifest itself is never modified. Image generation
validates all scene paths before rendering and writes each image atomically. A
later API failure leaves earlier completed files intact; check them before retrying.

**Providers:** `placeholder` (default) is deterministic and offline. `openai`
reads `OPENAI_API_KEY`; `gemini` reads `GEMINI_API_KEY`. Paid providers send
only the scene prompt plus style to the selected service and can incur charges.
They are never selected automatically and do not fall back to a fake success.
Select one explicitly, e.g. `--provider gemini --output-dir build/gemini`.
Do not put secrets in the episode file or source control.

| Provider | Request | Optional model override |
|---|---|---|
| OpenAI | [Image API](https://developers.openai.com/api/reference/resources/images/methods/generate), 1536×864 PNG | `OPENAI_IMAGE_MODEL` |
| Gemini | [Gemini native image generation](https://ai.google.dev/gemini-api/docs/image-generation), 16:9 PNG | `GEMINI_IMAGE_MODEL` |

Defaults are in `providers.py`. Use a model supporting the corresponding API and
aspect ratio. The Gemini native adapter does not depend on the retired
[Gemini Imagen endpoint](https://ai.google.dev/gemini-api/docs/imagen).
All providers deliver exactly 1920×1080 RGB; nonmatching dimensions are
center-cropped without stretching. The shared prompt style is defined once in
`STYLE`. It guides lighting and visual continuity, not guaranteed character identity.

**Studio/Python:** call `pipeline.images.generate_episode(manifest_path,
provider="placeholder", output_dir=None, overwrite=False)` from the backend; it
returns ordered output paths. For one scene, call
`render_scene(PROVIDERS[name](), number, title, prompt)`. Implement
`Provider.render(number, title, styled_prompt) -> PIL.Image.Image` and register the
class in `PROVIDERS` to add a provider. No Studio UI changes are included here.

**Fonts:** the slide uses a local CJK font if available (Noto Sans CJK, Malgun,
Apple SD Gothic). To use a different one, point `STORYBOARD_FONT` at its file.
The included renumbered, renamed Noto Sans CJK KR subset covers ASCII and all
demo scene titles even on a bare machine; new non-ASCII titles outside that
subset need a suitable local font. Upstream font: [Noto CJK](https://github.com/notofonts/noto-cjk);
license and copyright notices are in `assets/FONT-LICENSE.txt`.

**Shared contract:** once `shared/schemas/episode.schema.json` exists, install
`jsonschema>=4.18,<5` and rerun the tests. The schema test will then validate
the actual fixture (not a locally invented schema). Until #3 lands, it is
reported as skipped. Provider integrations are mock-tested, not billed/live-tested.
