"""Local regression tests for the snapshot, validation and sealed archive contract."""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

TOOL = Path(__file__).with_name("prepare-pages-package.py").resolve()


class CandidateTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.git("init", "-q")
        (self.root / "src").mkdir()
        (self.root / "src/page").write_text("source")
        self.git("add", "src")
        self.git("-c", "user.name=Fixture", "-c", "user.email=test@example.org",
                 "-c", "commit.gpgsign=false", "commit", "-qm", "fixture")
        self.commit = self.git("rev-parse", "HEAD")
        (self.root / "dist").mkdir()
        for name in ["index.html", "zh.html", "404.html", "sitemap.xml", "CNAME"]:
            (self.root / "dist" / name).write_text("hailinklabs.com" if name == "CNAME" else name)
        snapshot = json.loads(self.invoke("snapshot"))
        self.save("snapshot", snapshot)
        self.report = {
            "result": "PASS",
            "contentSourceCommit": self.commit,
            "snapshotSha256": snapshot["snapshotSha256"],
            "validation": dict.fromkeys("lint typecheck release build seo browser scope".split(), "fixture"),
        }
        self.save("report", self.report)

    def git(self, *args):
        return subprocess.check_output(["git", *args], cwd=self.root, text=True).strip()

    def save(self, name, data):
        (self.root / name).write_text(json.dumps(data))

    def invoke(self, command, failure=None):
        args = [sys.executable, str(TOOL), command, "--source-commit", self.commit]
        if command != "snapshot":
            args += ["--snapshot", "snapshot", "--validation", "report"]
        done = subprocess.run(args, cwd=self.root, text=True, capture_output=True)
        if failure:
            self.assertNotEqual(done.returncode, 0)
            self.assertIn(failure, done.stderr)
        else:
            self.assertEqual(done.returncode, 0, done.stderr)
        return done.stdout

    def test_stale_source_and_modified_files(self):
        (self.root / "dist/index.html").write_text("changed")
        self.invoke("package", "Candidate file differences: index.html")
        (self.root / "src/page").write_text("changed")
        self.invoke("snapshot", "Source differs from the selected commit: src/page")

    def test_stale_report(self):
        self.save("report", {**self.report, "contentSourceCommit": "0" * 40})
        self.invoke("package", "different source commit")
        self.save("report", {**self.report, "snapshotSha256": "0" * 64})
        self.invoke("package", "different build")
        self.assertFalse((self.root / ".pages-release").exists())

    def test_archive_readback_and_tampering(self):
        self.invoke("package")
        self.invoke("verify")
        (self.root / ".pages-release/site.tar.gz").write_bytes(b"changed")
        self.invoke("verify", "Archive SHA-256 mismatch")


if __name__ == "__main__":
    unittest.main()
