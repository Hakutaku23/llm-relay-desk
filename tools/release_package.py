from __future__ import annotations

import argparse
from pathlib import Path
from typing import Sequence


REQUIRED_PATHS = (
    Path("app.py"),
    Path("requirements.txt"),
    Path("llm_relay_desk"),
    Path("static"),
    Path("monitor"),
    Path("frontend/dist/index.html"),
    Path("frontend/dist/assets"),
)

FORBIDDEN_PATHS = (
    Path(".agents"),
    Path(".env"),
    Path(".pytest_cache"),
    Path("data/config.json"),
    Path("data/prompts.json"),
    Path("data/secrets.enc"),
    Path("data/debug_logs"),
    Path("frontend/coverage"),
    Path("frontend/node_modules"),
    Path("frontend/playwright-report"),
    Path("frontend/test-results"),
    Path("frontend/tests"),
    Path("tests"),
    Path("tools/mock_upstream"),
)


def validate_release_package(root: Path) -> list[str]:
    package_root = root.resolve()
    errors: list[str] = []

    for relative in REQUIRED_PATHS:
        if not (package_root / relative).exists():
            errors.append(f"missing required path: {relative.as_posix()}")

    assets = package_root / "frontend/dist/assets"
    if assets.is_dir() and not any(path.is_file() for path in assets.iterdir()):
        errors.append("frontend/dist/assets contains no built assets")

    for relative in FORBIDDEN_PATHS:
        if (package_root / relative).exists():
            errors.append(f"forbidden path present: {relative.as_posix()}")

    cache_names = {"__pycache__", ".mypy_cache", ".ruff_cache"}
    for path in package_root.rglob("*"):
        if path.name in cache_names or (path.is_file() and path.suffix == ".pyc"):
            errors.append(
                f"cache path present: {path.relative_to(package_root).as_posix()}"
            )

    return errors


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Validate an unpacked LLM Relay Desk release directory.",
    )
    parser.add_argument("package_directory", type=Path)
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    errors = validate_release_package(args.package_directory)
    if errors:
        for error in errors:
            print(error)
        return 1
    print("Release package contents are valid.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
