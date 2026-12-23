import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest import mock
import zipfile


ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("seed_package", ROOT / "scripts/prepare-seed-package.py")
package = importlib.util.module_from_spec(spec)
spec.loader.exec_module(package)
inspector = package.seed_input


def fixture_archive(path, bad_link=False, missing_inventory=False, body_id=None):
    market = {
        "marketId": "test-market", "solarSystemId": "test-system",
        "inventory": [{"itemId": "x", "stock": 1, "maxStock": 1, "restockPerInterval": 1,
                       "marketCanBuy": True, "marketCanSell": True}],
        "shipListings": [{"listingId": "s", "itemId": "ship", "shipModel": "s",
                          "displayName": "s", "tier": 1, "unitPrice": 1,
                          "quantityAvailable": 1, "status": "available",
                          "createdAt": "2000-01-01T12:00:00.000Z", "starterInventory": []}],
        "ledger": [], "lastRestockAt": "2000-01-01T12:00:00.000Z",
    }
    if missing_inventory:
        del market["inventory"]
    bulk = {
        "schemaVersion": "non-sol-bulk-hypothetical-v1", "systemId": "test-system",
        "status": "ready", "planSha256": "abc", "baseBodies": [], "generatedBodies": [],
        "market": market,
    }
    if body_id:
        bulk["baseBodies"] = [{"id": body_id, "spatial": {"solarSystemId": "test-system"}}]
    density = {
        "schemaVersion": "non-sol-market-density-v2", "systemId": "test-system",
        "status": "ready", "baselinePlanSha256": "wrong" if bad_link else "abc",
        "markets": [], "preservedMarkets": [],
    }
    payloads = {
        inspector.BULK + "test-system.json": json.dumps(bulk).encode(),
        inspector.DENSITY + "test-system.json": json.dumps(density).encode(),
    }
    manifest = {name: {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
                for name, data in payloads.items()}
    with zipfile.ZipFile(path, "w") as archive:
        for name, data in payloads.items():
            archive.writestr(name, data)
        archive.writestr(inspector.MANIFEST, json.dumps(manifest))


class SeedPackageTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.input = self.root / "input.zip"
        fixture_archive(self.input)

    def test_semver_filename(self):
        self.assertEqual(inspector.package_filename("1.2.3-rc.1+build.4"),
                         "seed-package-v1.2.3-rc.1+build.4.zip")
        for value in ("01.2.3", "1.2", "1.2.3-01", "v1.2.3", "1.2.3/../x"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                inspector.package_filename(value)

    def test_input_link_initialization_and_digest(self):
        self.assertEqual(inspector.inspect(self.input, 1)["bulkPlans"], 1)
        fixture_archive(self.input, bad_link=True)
        with self.assertRaisesRegex(ValueError, "linked plans"):
            inspector.inspect(self.input, 1)
        fixture_archive(self.input, missing_inventory=True)
        with self.assertRaisesRegex(ValueError, "market initialization"):
            inspector.inspect(self.input, 1)
        fixture_archive(self.input)
        with zipfile.ZipFile(self.input, "a") as archive:
            archive.writestr("unlisted", "x")
        with self.assertRaisesRegex(ValueError, "entries do not match"):
            inspector.inspect(self.input, 1)

    def test_prepare_verify_and_no_overwrite(self):
        output = self.root / "seed-package-v1.0.0.zip"
        original_inspect = inspector.inspect
        mocked_built = {key: {} for key in ("sol", "npcs", "copperValeSeed",
                        "copperValeDensity", "legacyMarkets", "stars", "solarSystems")}
        with mock.patch.object(inspector, "inspect", side_effect=lambda path: original_inspect(path, 1)), \
                mock.patch.object(package, "verify_plan_hashes", return_value=2), \
                mock.patch.object(package, "build_components", return_value=mocked_built):
            result = package.prepare(self.input, output, "1.0.0")
            self.assertEqual(result["componentsVerified"], len(package.COMPONENTS))
            self.assertEqual(result["fieldPolicyReview"], "complete")
            with zipfile.ZipFile(output) as source:
                policy = json.loads(source.read(package.COMPONENTS["fieldPolicy"]))
            self.assertEqual(policy["reviewStatus"], "complete")
            self.assertEqual(policy["defaultExistingRecordPolicy"], "preserve")
            before = output.read_bytes()
            with self.assertRaises(FileExistsError):
                package.prepare(self.input, output, "1.0.0")
            self.assertEqual(output.read_bytes(), before)
        self.assertEqual(package.verify(output)["packageId"], "stellar-universe")
        with zipfile.ZipFile(output) as source:
            entries = {name: source.read(name) for name in source.namelist()}
        entries[package.COMPONENTS["sol"]] = b"changed"
        with zipfile.ZipFile(output, "w") as target:
            for name, data in entries.items():
                target.writestr(name, data)
        with self.assertRaisesRegex(ValueError, "digest mismatch"):
            package.verify(output)

    def test_jax_preserves_prior_package_and_unrelated_components(self):
        active = self.root / "active"
        active.mkdir()
        baseline = active / "seed-package-v1.0.4.zip"
        staging = self.root / "staging"
        staging.mkdir()
        output = staging / "seed-package-v1.0.5.zip"
        built = {
            "sol": {"epoch": "2000-01-01T12:00:00.000Z", "bodies": [{"id": "sol-sun"}],
                    "markets": [{"shipListings": [{"itemId": "scavenger-pod", "starterInventory": []}]}]},
            "npcs": {"busts": [], "owners": [{"npcId": "original"}]},
        }
        with mock.patch.object(inspector, "inspect", return_value={
                "archiveSha256": hashlib.sha256(self.input.read_bytes()).hexdigest()}), \
                mock.patch.object(package, "verify_plan_hashes", return_value=2), \
                mock.patch.object(package, "build_components", return_value={
                    **built, "copperValeSeed": {}, "copperValeDensity": {}, "legacyMarkets": [],
                    "stars": [], "solarSystems": []}):
            package.prepare(self.input, baseline, "1.0.4")
        original = baseline.read_bytes()
        with self.assertRaises(ValueError):
            package.add_jax(baseline, active / output.name, "1.0.5")
        with self.assertRaises(ValueError):
            package.add_jax(baseline, staging / baseline.name, "1.0.4")
        result = package.add_jax(baseline, output, "1.0.5")
        self.assertEqual(result["podListingsUpdated"], 1)
        self.assertEqual(original, baseline.read_bytes())
        with self.assertRaises(FileExistsError):
            package.add_jax(baseline, output, "1.0.5")
        with zipfile.ZipFile(baseline) as before, zipfile.ZipFile(output) as after:
            for key, name in package.COMPONENTS.items():
                if key not in ("sol", "npcs"):
                    self.assertEqual(before.read(name), after.read(name))
            npcs = json.loads(after.read(package.COMPONENTS["npcs"]))
            self.assertEqual(npcs["owners"], built["npcs"]["owners"])
            self.assertEqual(npcs["busts"][0]["npcId"], "npc-jax")
            sol = json.loads(after.read(package.COMPONENTS["sol"]))
            self.assertEqual(sol["bodies"], built["sol"]["bodies"])
            kit = sol["markets"][0]["shipListings"][0]["starterInventory"]
            self.assertEqual(kit[0]["itemType"], "transponder")

    def test_failed_build_removes_only_new_output(self):
        output = self.root / "seed-package-v1.0.0.zip"
        with mock.patch.object(inspector, "inspect", side_effect=ValueError("broken input")):
            with self.assertRaisesRegex(ValueError, "broken input"):
                package.prepare(self.input, output, "1.0.0")
        self.assertFalse(output.exists())
        self.assertTrue(self.input.exists())

    def test_filename_mismatch_rejected(self):
        with self.assertRaisesRegex(ValueError, "filename"):
            package.prepare(self.input, self.root / "other.zip", "1.0.0")

    def test_cross_domain_body_collision_is_rejected(self):
        fixture_archive(self.input, body_id="collision")
        built = {
            "sol": {"bodies": [{"id": "collision"}], "markets": []},
            "copperValeSeed": {"bodies": [], "market": {"marketId": "copper"}},
            "copperValeDensity": {"markets": []}, "legacyMarkets": [],
            "solarSystems": [],
        }
        with self.assertRaisesRegex(ValueError, "Cross-domain body identity collision"):
            package.verify_plan_hashes(self.input, built)


if __name__ == "__main__":
    unittest.main()
