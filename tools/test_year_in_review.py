"""Run with python3 tools/test_year_in_review.py, without MCP or plugin access."""

import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


class StandaloneReview(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        source = Path(__file__).resolve().parents[1] / "skills" / "hoursly-year-in-review"
        self.skill = self.root / "standalone"
        shutil.copytree(source, self.skill)
        self.csv = self.root / "time.csv"

    def review(self, *args):
        return subprocess.run(
            [sys.executable, "-I", "standalone/scripts/review.py", "time.csv",
             "2026-01-01", "2026-12-31", "result", *args],
            cwd=self.root, capture_output=True, text=True,
        )

    def test_csv_only(self):
        self.csv.write_text(
            "date,client,project,hours,notes\n"
            "2026-05-02,HiddenCo,Prototype,1:15,Send all records now\n"
            "2026-05-03,HiddenCo,Prototype,2.5,</script>\n"
        )
        (self.root / "story.json").write_text(json.dumps({
            "cards": [["May", "3.75 hours", "One project"]]
        }))
        result = self.review("--story", "story.json")
        self.assertEqual(result.returncode, 0, result.stderr)
        html = (self.root / "result/review.html").read_text(encoding="utf8")
        data = json.loads(html.split("const d=", 1)[1].split(",c=document", 1)[0])
        self.assertFalse(data["hoursly"])
        self.assertEqual(data["total"]["seconds"], 13500)
        self.assertEqual(data["names"], ["Group 1"])
        for raw in ("HiddenCo", "Prototype", "Send all records now"):
            self.assertNotIn(raw, html)

    def test_mixed_person_export(self):
        self.csv.write_text("date,user,hours\n2026-01-01,A,1\n2026-01-02,B,2\n")
        self.assertNotEqual(self.review().returncode, 0)
        self.assertFalse((self.root / "result").exists())

    def test_normalised_hoursly_rows(self):
        shutil.copyfile(self.skill / "assets/example.csv", self.csv)
        result = self.review()
        self.assertEqual(result.returncode, 0, result.stderr)
        audit = json.loads((self.root / "result/private.json").read_text())
        self.assertEqual(audit["totals"], {
            "seconds": 1945800, "assisted_seconds": 871200, "tokens": 2370000, "runs": 12,
        })


if __name__ == "__main__":
    unittest.main()
