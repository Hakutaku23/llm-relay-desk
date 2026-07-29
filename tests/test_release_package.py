import json
from pathlib import Path

from llm_relay_desk.settings import APP_VERSION
from tools.release_package import main, validate_release_package


def make_release_tree(root: Path) -> None:
    for directory in (
        "llm_relay_desk",
        "static",
        "monitor",
        "frontend/dist/assets",
    ):
        (root / directory).mkdir(parents=True, exist_ok=True)
    (root / "app.py").write_text("", encoding="utf-8")
    (root / "requirements.txt").write_text("", encoding="utf-8")
    (root / "frontend/dist/index.html").write_text(
        '<script type="module" src="/ui/assets/app-abc123.js"></script>',
        encoding="utf-8",
    )
    (root / "frontend/dist/assets/app-abc123.js").write_text(
        "console.log('release')",
        encoding="utf-8",
    )


def test_release_package_accepts_minimal_runtime_tree(tmp_path: Path) -> None:
    make_release_tree(tmp_path)
    assert validate_release_package(tmp_path) == []
    assert main([str(tmp_path)]) == 0


def test_release_package_rejects_missing_build_and_development_data(
    tmp_path: Path,
) -> None:
    make_release_tree(tmp_path)
    (tmp_path / "frontend/dist/index.html").unlink()
    (tmp_path / "frontend/node_modules").mkdir(parents=True)
    (tmp_path / "data").mkdir()
    (tmp_path / "data/secrets.enc").write_text("not-a-secret", encoding="utf-8")
    (tmp_path / "llm_relay_desk/__pycache__").mkdir()

    errors = validate_release_package(tmp_path)

    assert "missing required path: frontend/dist/index.html" in errors
    assert "forbidden path present: frontend/node_modules" in errors
    assert "forbidden path present: data/secrets.enc" in errors
    assert "cache path present: llm_relay_desk/__pycache__" in errors


def test_release_version_metadata_is_consistent() -> None:
    project_root = Path(__file__).resolve().parents[1]
    package = json.loads(
        (project_root / "frontend/package.json").read_text(encoding="utf-8")
    )
    package_lock = json.loads(
        (project_root / "frontend/package-lock.json").read_text(encoding="utf-8")
    )
    readme = (project_root / "README.md").read_text(encoding="utf-8")

    assert package["version"] == APP_VERSION
    assert package_lock["version"] == APP_VERSION
    assert package_lock["packages"][""]["version"] == APP_VERSION
    assert f"Current release: `{APP_VERSION}`" in readme
