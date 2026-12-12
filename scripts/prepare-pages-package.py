"""Snapshot and package a locally verified Hailink Labs Pages build."""

import argparse
import gzip
import hashlib
import io
import json
import re
import subprocess
import sys
import tarfile
import tempfile
from datetime import date
from pathlib import Path


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def public_files(root):
    entries = {}
    for path in sorted(root.rglob("*")):
        relative = path.relative_to(root)
        name = relative.as_posix()
        top = relative.parts[0]
        if path.is_symlink() or top.startswith(".git") or top == "internal":
            raise ValueError(f"Unexpected release path: {name}")
        if path.is_dir():
            continue
        if not path.is_file():
            raise ValueError(f"Expected a regular file: {name}")
        entries[name] = path.read_bytes()
    required = {"index.html", "zh.html", "404.html", "sitemap.xml", "CNAME"}
    missing = required.difference(entries)
    if missing:
        raise ValueError(f"Missing Pages content: {', '.join(sorted(missing))}")
    if entries["CNAME"].strip() != b"hailinklabs.com":
        raise ValueError("Unexpected Pages custom domain")
    entries.setdefault(".nojekyll", b"")
    return dict(sorted(entries.items()))


def check_archive(archive, files):
    with tarfile.open(archive, "r:gz") as tar:
        recovered = {}
        for member in tar:
            name = member.name.removeprefix("./")
            if not member.isfile() or name not in files or name in recovered:
                raise ValueError(f"Unexpected release member: {name}")
            recovered[name] = sha256(tar.extractfile(member).read())
    check_files(files, recovered)


def pack(archive, entries, expected):
    with archive.open("wb") as raw:
        with gzip.GzipFile(filename="", fileobj=raw, mode="wb", compresslevel=9, mtime=0) as compressed:
            with tarfile.open(fileobj=compressed, mode="w", format=tarfile.PAX_FORMAT) as tar:
                for name, data in entries.items():
                    member = tarfile.TarInfo("./" + name)
                    member.size = len(data)
                    member.mode = 0o644
                    tar.addfile(member, io.BytesIO(data))
    check_archive(archive, expected)
    return sha256(archive.read_bytes())


def check_source(commit):
    # A later documentation or package commit may still contain identical inputs.
    inputs = ["src", "public", "scripts", "tests", "package*.json", "*.config.*", "tsconfig.json"]
    def git(*args):
        return subprocess.check_output(["git", *args], text=True).splitlines()
    changed = git("diff", "--name-only", commit, "--", *inputs)
    changed += git("ls-files", "--others", "--exclude-standard", "--", *inputs)
    if changed:
        raise ValueError("Source differs from the selected commit: " + ", ".join(changed))


def check_files(before, after):
    changed = sorted(k for k in before.keys() | after.keys() if before.get(k) != after.get(k))
    if changed:
        raise ValueError("Candidate file differences: " + ", ".join(changed))


def check_snapshot(expected, actual):
    if expected.get("contentSourceCommit") != actual["contentSourceCommit"]:
        raise ValueError("The candidate belongs to a different source commit")
    check_files(expected.get("files", {}), actual["files"])
    if expected != actual:
        raise ValueError("Candidate snapshot metadata differs")


def snapshot_digest(snapshot):
    return sha256(json.dumps(snapshot, sort_keys=True, separators=(",", ":")).encode())


def verify_package(output, snapshot, validation):
    manifest = json.loads((output / "manifest.json").read_text())
    check_snapshot({k: manifest.get(k) for k in snapshot}, snapshot)
    if manifest.get("validation") != validation or manifest.get("snapshotSha256") != snapshot_digest(snapshot):
        raise ValueError("The package does not match the validation record")
    archive = output / "site.tar.gz"
    if sha256(archive.read_bytes()) != manifest.get("packageSha256"):
        raise ValueError("Archive SHA-256 mismatch")
    check_archive(archive, snapshot["files"])
    return manifest["packageSha256"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    shared = argparse.ArgumentParser(add_help=False)
    shared.add_argument("--dist", type=Path, default=Path("dist"))
    shared.add_argument("--source-commit", required=True, help="Full verified website source commit")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("snapshot", parents=[shared], help="Write the candidate file hashes to stdout")
    package = argparse.ArgumentParser(add_help=False)
    package.add_argument("--snapshot", type=Path, required=True)
    package.add_argument("--validation", type=Path, required=True)
    package.add_argument("--output-dir", type=Path, default=Path(".pages-release"))
    commands.add_parser("verify", parents=[shared, package], help="Check a sealed package against source, build and report")
    package = commands.add_parser("package", parents=[shared, package], help="Verify and write the release pair")
    package.add_argument("--date", type=date.fromisoformat, default=date.today())
    args = parser.parse_args()
    if not re.fullmatch(r"[0-9a-f]{40}", args.source_commit):
        parser.error("--source-commit must be a full lowercase Git SHA-1")
    check_source(args.source_commit)
    entries = public_files(args.dist)
    files = {name: sha256(data) for name, data in entries.items()}
    snapshot = {"contentSourceCommit": args.source_commit, "files": files}
    if args.command == "snapshot":
        print(json.dumps({**snapshot, "snapshotSha256": snapshot_digest(snapshot)}, indent=2))
        return

    saved = json.loads(args.snapshot.read_text())
    recorded = saved.pop("snapshotSha256", None)
    check_snapshot(saved, snapshot)
    if recorded != snapshot_digest(snapshot):
        raise ValueError("Snapshot digest missing or incorrect")
    report = json.loads(args.validation.read_text())
    if not isinstance(report, dict) or report.get("result") != "PASS":
        raise ValueError("The local validation report must confirm result PASS")
    if report.get("contentSourceCommit") != args.source_commit:
        raise ValueError("The validation report belongs to a different source commit")
    if report.get("snapshotSha256") != recorded:
        raise ValueError("The validation report belongs to a different build")
    validation = report.get("validation")
    required = {"lint", "typecheck", "release", "build", "seo", "browser", "scope"}
    if not isinstance(validation, dict) or not required.issubset(validation):
        raise ValueError("The validation report is missing required checks or scope")
    if not all(isinstance(detail, str) and detail.strip() for detail in validation.values()):
        raise ValueError("Validation details must be nonempty strings")

    output = args.output_dir.resolve()
    if output.is_relative_to(args.dist.resolve()):
        raise ValueError("The release output must be outside dist")
    if args.command == "verify":
        print(f"Verified {args.source_commit} {verify_package(output, snapshot, validation)} {len(files)} files")
        return
    output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output) as work:
        archive = Path(work) / "site.tar.gz"
        digest = pack(archive, entries, files)
        manifest = {
            "contentSourceCommit": args.source_commit,
            "date": args.date.isoformat(),
            "packageSha256": digest,
            "snapshotSha256": recorded,
            "validation": validation,
            "files": files,
        }
        metadata = Path(work) / "manifest.json"
        metadata.write_text(json.dumps(manifest, indent=2) + "\n")
        archive.replace(output / archive.name)
        metadata.replace(output / metadata.name)
    print(f"{args.source_commit} {digest} {len(files)} files")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, tarfile.TarError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
