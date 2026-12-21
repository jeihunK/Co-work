import argparse
import sys

from . import PROVIDERS, generate_episode


def main(argv=None):
    parser = argparse.ArgumentParser(description="Generate 1920×1080 storyboard or provider images for an episode.")
    parser.add_argument("manifest", help="Episode JSON")
    parser.add_argument("--provider", choices=sorted(PROVIDERS), default="placeholder")
    parser.add_argument("--output-dir", help="Base for scene image paths (default: manifest directory)")
    parser.add_argument("--overwrite", action="store_true", help="Replace existing scene images")
    args = parser.parse_args(argv)
    try:
        paths = generate_episode(args.manifest, args.provider, args.output_dir, overwrite=args.overwrite)
    except (ValueError, OSError) as exc:
        print(f"Scene images: {exc}", file=sys.stderr)
        return 2
    for p in paths:
        print(p)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
