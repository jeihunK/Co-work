import base64
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

from PIL import Image

from pipeline.images import generate_episode, ImageError, PROVIDERS, render_scene, SIZE, STYLE

ROOT = Path(__file__).resolve().parents[1]
DEMO = ROOT / "samples/ep01-demo/episode.json"


def sample_image():
    buf = io.BytesIO()
    Image.new("RGB", (40, 30), "#403020").save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode()


class SceneImages(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.out = Path(tmp.name)
        self.manifest = self.out / "test.json"

    def write(self, scenes):
        self.manifest.write_text(json.dumps({"scenes": scenes}), encoding="utf-8")

    def test_offline_fixture_no_fonts_network_or_keys(self):
        with patch.dict(os.environ, {}, clear=True), patch("pipeline.images.storyboard._FONTS", []), \
                patch("pipeline.images.providers.urlopen", side_effect=AssertionError("unexpected network")):
            paths = generate_episode(DEMO, output_dir=self.out)
            self.assertEqual(len(paths), 3)
            originals = [p.read_bytes() for p in paths]
            self.assertEqual(len(set(originals)), 3)
            for path in paths:
                with Image.open(path) as im:
                    self.assertEqual((im.size, im.mode, im.format), (SIZE, "RGB", "PNG"))
            generate_episode(DEMO, output_dir=self.out, overwrite=True)
            self.assertEqual(originals, [p.read_bytes() for p in paths])

    def test_keys_before_network_and_clean_cli_message(self):
        for provider, key in (("openai", "OPENAI_API_KEY"), ("gemini", "GEMINI_API_KEY")):
            with self.subTest(provider=provider):
                env = dict(os.environ)
                env.pop(key, None)
                result = subprocess.run(
                    [sys.executable, "-m", "pipeline.images", str(DEMO), "--provider", provider,
                     "--output-dir", str(DEMO.parent)], capture_output=True, text=True, env=env, cwd=ROOT)
                self.assertEqual(result.returncode, 2)
                self.assertIn(key, result.stderr)
                self.assertNotIn("Traceback", result.stderr)
        self.assertFalse(list(self.out.rglob("*.png")))

    def test_adapters_request_style_and_aspect_ratio(self):
        b64 = sample_image()
        responses = {
            "openai": {"data": [{"b64_json": b64}]},
            "gemini": {"steps": [{"type": "model_output", "content": [{"type": "image", "data": b64}]}]},
        }
        with patch.dict(os.environ, {"OPENAI_API_KEY": "test", "GEMINI_API_KEY": "test"}, clear=True):
            for name, response in responses.items():
                with self.subTest(name=name), patch("pipeline.images.providers._post", return_value=response) as post:
                    image = render_scene(PROVIDERS[name](), 1, "시장", "뒷골목의 시장")
                    self.assertEqual(image.size, SIZE)
                    url, headers, body = post.call_args.args
                    self.assertNotIn("test", url)
                    if name == "openai":
                        self.assertEqual(headers["Authorization"], "Bearer test")
                        self.assertEqual(body["size"], "1536x864")
                        prompt = body["prompt"]
                    else:
                        self.assertEqual(headers["x-goog-api-key"], "test")
                        self.assertEqual(body["response_format"]["aspect_ratio"], "16:9")
                        prompt = body["input"][0]["text"]
                    self.assertTrue(prompt.startswith("뒷골목의 시장"))
                    self.assertTrue(prompt.endswith(STYLE))

    def test_bad_provider_responses(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": "test", "GEMINI_API_KEY": "test"}):
            for name in ("openai", "gemini"):
                with self.subTest(name=name), patch("pipeline.images.providers._post", return_value={}):
                    with self.assertRaisesRegex(ImageError, "no image"):
                        render_scene(PROVIDERS[name](), 1, "A", "B")
            with patch("pipeline.images.providers._post", return_value={"data": [{"b64_json": "not base64"}]}):
                with self.assertRaisesRegex(ImageError, "invalid image"):
                    render_scene(PROVIDERS["openai"](), 1, "A", "B")

    def test_preflight_no_partial_writes_for_bad_or_duplicate_paths(self):
        valid = {"title": "First", "prompt": "sun", "image": "ok.png"}
        for bad in ("../escape.png", "/abs.png", "C:/test.png", "sub\\test.png", "ok.png", "story.txt"):
            with self.subTest(path=bad):
                self.write([valid, {**valid, "image": bad}])
                with self.assertRaises(ImageError):
                    generate_episode(self.manifest)
                self.assertFalse((self.out / "ok.png").exists())

    def test_no_overwrite(self):
        self.write([{"title": "Test", "prompt": "market", "image": "prior.png"}])
        prior = self.out / "prior.png"
        prior.write_bytes(b"original")
        with self.assertRaisesRegex(ImageError, "already exists"):
            generate_episode(self.manifest)
        self.assertEqual(prior.read_bytes(), b"original")

    def test_cli(self):
        r = subprocess.run([sys.executable, "-m", "pipeline.images", str(DEMO),
                            "--output-dir", str(self.out)], cwd=ROOT, text=True, capture_output=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(len(list(self.out.rglob("*.png"))), 3)

    def test_fixture_editorial_requirements(self):
        doc = json.loads(DEMO.read_text(encoding="utf-8"))
        self.assertEqual(len(doc["scenes"]), 3)
        syllables = sum("가" <= c <= "힣" for c in doc["narration"])
        self.assertTrue(210 <= syllables <= 370, syllables)
        self.assertEqual(set(doc["metadata"]["titles"]), {"A", "B"})
        self.assertIn("Super Thanks", doc["metadata"]["description"])
        self.assertNotIn("쿠팡", str(doc["metadata"]))

    @unittest.skipUnless((ROOT / "shared/schemas/episode.schema.json").is_file(),
                         "Awaiting canonical episode schema from #3")
    def test_shared_episode_schema(self):
        # Install jsonschema when running the shared contract check. Do not silently accept schema drift.
        from jsonschema.validators import validator_for
        schema = json.loads((ROOT / "shared/schemas/episode.schema.json").read_text(encoding="utf-8"))
        validator = validator_for(schema)
        validator.check_schema(schema)
        validator(schema).validate(json.loads(DEMO.read_text(encoding="utf-8")))


if __name__ == "__main__":
    unittest.main()
