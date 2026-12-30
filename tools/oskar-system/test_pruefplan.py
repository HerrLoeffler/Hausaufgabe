"""Exercise the controller's hidden test generator with the real workshop, offline."""
from copy import deepcopy
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import unittest


HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("oskar_system_pruefplan", HERE / "pruefplan.py")
plan = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(plan)


def encoded(data):
    return json.dumps(data, sort_keys=True, allow_nan=False)


class Pruefplan(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        reference = Path(os.environ.get("OSKAR_WERKBANK", "results/tools/oskar-werkbank"))
        source = (HERE.parent / "oskar-ci" / "fixtures.mjs").read_bytes()
        cls.rows = json.loads(subprocess.check_output(
            ["node", "--input-type=module"], input=source, cwd=reference, timeout=30
        ))

    def test_blindes_material_und_kontrollen(self):
        original = deepcopy(self.rows)
        identities = [{k: row[k] for k in ("id", "seed", "revision")} for row in self.rows]
        self.assertEqual(len(identities), 200)
        for key, module in plan.MODULE.items():
            with self.subTest(key=key):
                self.assertEqual(set(module), {"title", "goal", "contract"})
                self.assertNotIn("unseen-", encoded(module))
                tests = plan.cases(key, self.rows, "a")
                self.assertLess(len(encoded(tests).encode()), 3_000_000)
                baseline = tests[:200]
                self.assertEqual(identities, [x["variant"] for x, _ in baseline])
                self.assertEqual(len({encoded(x) for x, _ in baseline}), 200)
                self.assertTrue(all(isinstance(y, str) and y != "invalid" for _, y in baseline))
                self.assertGreaterEqual(len({y for x,y in tests}), 4)
                self.assertIn((None, "invalid"), tests)
                hidden = {x["variant"]["id"] for x,_ in tests[200:]
                          if isinstance(x,dict) and x.get("variant",{}).get("id","").startswith("unseen-")}
                self.assertEqual(len(hidden), 2)
                # Same input with inconsistent expectations would be impossible to satisfy.
                known = {}
                for x,y in tests:
                    self.assertEqual(known.setdefault(encoded(x), y),y)
        self.assertEqual(original, self.rows)

    def test_auftraege_sind_wiederholbar_aber_nicht_auswendig_lernbar(self):
        for key in plan.MODULE:
            first = plan.cases(key, self.rows, "a")
            self.assertEqual(first, plan.cases(key, self.rows, "a"))
            self.assertNotEqual(first, plan.cases(key, self.rows, "b"))
            shuffled = list(reversed(self.rows))
            self.assertEqual(shuffled[0]["id"], plan.cases(key, shuffled, "a")[0][0]["variant"]["id"])

    def test_keine_stille_ersatzwerkbank(self):
        with self.assertRaises(ValueError):
            plan.cases("korrektur", self.rows[:-1], "x")
        with self.assertRaises(ValueError):
            plan.cases("korrektur", self.rows[:-1]+[self.rows[-2]], "x")
        with self.assertRaises(KeyError):
            plan.cases("unbekannt", self.rows, "x")

    def test_korrektur_uebernimmt_offene_antworten(self):
        baseline = plan.cases("korrektur", self.rows, "a")[:200]
        self.assertTrue(any(y=="manual" for _,y in baseline))
        for (x,y), row in zip(baseline, self.rows):
            self.assertEqual(row["checks"], x["first"]["scores"])
            self.assertEqual("manual" if None in row["checks"].values() else "consistent", y)

    def test_nachweise_und_abgabe_sind_an_startwert_gebunden(self):
        for module, field, status in [("nachweise","evidence","missing"), ("abgabe","stored","conflict")]:
            tests = plan.cases(module, self.rows, "b")
            self.assertTrue(any(y==status and any(
                item["variant"]["seed"] != x["variant"]["seed"] and
                item["variant"]["revision"] == x["variant"]["revision"]
                for item in x[field]) for x,y in tests))


if __name__ == "__main__":
    unittest.main()
