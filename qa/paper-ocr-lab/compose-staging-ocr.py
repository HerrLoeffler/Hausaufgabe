#!/usr/bin/env python3
"""Build a narrow OCR-memory overlay against independently verified Staging inputs."""

from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile
import json
import subprocess

HERE = Path(__file__).resolve().parent
PROJECT = "gradecrew-staging-2026"
CALLABLE = "scanEvidenceAction"
SERVICE = "lib/scan-service.js"
MEMORY = "lib/scan-ocr-memory.js"
SCAN_UI = "scan/scan-ui.mjs"


def digest(data):
    return sha256(data).hexdigest()


def read_archived_files(candidate):
    with ZipFile(candidate) as archive:
        files = {}
        for member in archive.infolist():
            if member.is_dir():
                continue
            path = PurePosixPath(member.filename)
            if path.is_absolute() or ".." in path.parts or member.filename in files:
                raise ValueError(f"Unsafe or duplicate archive entry: {member.filename}")
            files[member.filename] = archive.read(member)
        return files


def compose(source, callable_hash, ui, ui_hash):
    before = source.read_bytes()
    if digest(before) != callable_hash or digest(ui.read_bytes()) != ui_hash:
        raise ValueError("Staging input differs from verified checksum.")
    files = read_archived_files(source)
    if SERVICE not in files or MEMORY in files:
        raise ValueError("Use the effective archive of the existing scan callable before this change.")
    with TemporaryDirectory() as tmp:
        checkout = Path(tmp)
        local_service = checkout / "assessment-functions" / SERVICE
        local_ui = checkout / SCAN_UI
        local_service.parent.mkdir(parents=True)
        local_ui.parent.mkdir()
        local_service.write_bytes(files[SERVICE])
        local_ui.write_bytes(ui.read_bytes())
        for patch in ("staging-scan-service.patch", "staging-scan-ui.patch"):
            subprocess.run(["git", "apply", str(HERE / patch)], cwd=checkout, check=True)
        memory = HERE.parents[1] / "assessment-functions" / MEMORY
        for js in (local_service, local_ui, memory):
            subprocess.run(["node", "--check", str(js)], check=True)
        files[SERVICE] = local_service.read_bytes()
        files[MEMORY] = memory.read_bytes()
        return files, local_ui.read_bytes()


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--live-scan-archive", required=True, type=Path)
    parser.add_argument("--live-scan-sha256", required=True)
    parser.add_argument("--live-scan-ui", required=True, type=Path)
    parser.add_argument("--live-ui-sha256", required=True)
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    files, ui = compose(args.live_scan_archive, args.live_scan_sha256, args.live_scan_ui, args.live_ui_sha256)
    args.out.mkdir(mode=0o700, parents=True, exist_ok=False)
    archive = args.out / "scanEvidenceAction.zip"
    with ZipFile(archive, "w", ZIP_DEFLATED) as result:
        for name, data in files.items():
            result.writestr(name, data)
    after = read_archived_files(archive)
    before = read_archived_files(args.live_scan_archive)
    if after.keys() - before.keys() != {MEMORY} or before.keys() - after.keys() or {
        key for key in before if before[key] != after[key]
    } != {SERVICE}:
        raise ValueError("Unexpected callable source delta.")
    image = args.out / SCAN_UI
    image.parent.mkdir()
    image.write_bytes(ui)
    proof = {
        "project": PROJECT,
        "callable": CALLABLE,
        "inputs": {"callableSha256": args.live_scan_sha256, "uiSha256": args.live_ui_sha256},
        "outputs": {"callableSha256": digest(archive.read_bytes()), "uiSha256": digest(ui)},
        "callableFilesChanged": [SERVICE, MEMORY],
        "hostingFilesChanged": [SCAN_UI],
        "unchangedCallableFiles": len(before) - 1,
    }
    (args.out / "manifest.json").write_text(json.dumps(proof, indent=2) + "\n")
    print(json.dumps(proof))


if __name__ == "__main__":
    main()
