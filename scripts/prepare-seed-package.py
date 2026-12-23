"""Prepare an offline seed-package candidate; no database access or migration."""

import argparse
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import re
import subprocess
import zipfile


ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("seed_input", ROOT / "scripts/inspect-seed-input.py")
seed_input = importlib.util.module_from_spec(spec)
spec.loader.exec_module(seed_input)

SCHEMA = "stellar-seed-package-v1"
PACKAGE_ID = "stellar-universe"
MANIFEST = "manifest.json"
COMPONENTS = {
    "nonSolDelivery": "seed/non-sol-delivery.zip",
    "sol": "seed/sol.json",
    "npcs": "seed/npcs.json",
    "copperValeSeed": "seed/copper-vale-seed.json",
    "copperValeDensity": "seed/copper-vale-density.json",
    "legacyMarkets": "seed/legacy-markets.json",
    "stars": "catalog/stars.json",
    "solarSystems": "catalog/solar-systems.json",
    "fieldPolicy": "metadata/field-policy.json",
    "exoplanetLicense": "attribution/exoplanet-license.md",
    "exoplanetReferences": "attribution/exoplanet-references.json",
    "solComets": "attribution/sol-comets.json",
    "solSatellites": "attribution/sol-satellites.json",
    "solSources": "attribution/sol-sources.txt",
}
HISTORICAL_REPORT = "artifacts/non-sol-market-density-v2/offline-report.json"
EVIDENCE_SCOPE = "baseline-only-not-transformed-validation"


def version_key(version):
    match = seed_input.SEMVER.fullmatch(version) if isinstance(version, str) else None
    if not match:
        raise ValueError("Invalid transformation baseline version")
    core = tuple(int(value) for value in match.group(1, 2, 3))
    prerelease = match.group(4)
    if prerelease is None:
        return core, ((2, ""),)
    return core, tuple((0, int(part)) if part.isdigit() else (1, part)
                       for part in prerelease.split("."))


def validate_evidence(evidence, version):
    if (not isinstance(evidence, dict) or set(evidence) != {
            "policy", "baselinePackageVersion", "baselineManifestSha256",
            "baselinePackageSha256", "historicalDensityReportSha256",
            "historicalCopperValeP4Sha256", "historicalEvidenceScope"} or
            evidence["policy"] != "planet-physical-family-v1" or
            evidence["historicalEvidenceScope"] != EVIDENCE_SCOPE or
            version_key(evidence["baselinePackageVersion"]) >= version_key(version) or
            any(not isinstance(evidence[key], str) or not re.fullmatch(r"[a-f0-9]{64}", evidence[key])
                for key in ("baselineManifestSha256", "baselinePackageSha256",
                            "historicalDensityReportSha256", "historicalCopperValeP4Sha256"))):
        raise ValueError("Invalid seed transformation evidence")


def _encoded(value):
    return (json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
            + "\n").encode("utf-8")


def verify(path):
    path = Path(path)
    with zipfile.ZipFile(path) as archive:
        names = archive.namelist()
        if len(names) != len({name.casefold() for name in names}):
            raise ValueError("Duplicate or case-colliding ZIP entries")
        for name in names:
            seed_input._safe(name)
        manifest = seed_input._json(archive.read(MANIFEST))
        is_v2 = isinstance(manifest, dict) and manifest.get("schemaVersion") == "stellar-seed-package-v2"
        keys = {"schemaVersion", "packageId", "packageVersion", "components"}
        if is_v2:
            keys.add("transformationEvidence")
        if (not isinstance(manifest, dict) or set(manifest) != keys or
                manifest["schemaVersion"] not in (SCHEMA, "stellar-seed-package-v2") or
                manifest["packageId"] != PACKAGE_ID or
                path.name != seed_input.package_filename(manifest["packageVersion"]) or
                not isinstance(manifest["components"], dict) or
                set(manifest["components"]) != set(COMPONENTS)):
            raise ValueError("Invalid package manifest or filename")
        if is_v2:
            validate_evidence(manifest["transformationEvidence"], manifest["packageVersion"])
        if set(names) != {MANIFEST, *COMPONENTS.values()}:
            raise ValueError("Unexpected or missing package entries")
        for key, name in COMPONENTS.items():
            item = manifest["components"][key]
            if (not isinstance(item, dict) or set(item) != {"path", "bytes", "sha256"} or
                    item["path"] != name or type(item["bytes"]) is not int or
                    item["bytes"] < 0 or not isinstance(item["sha256"], str)):
                raise ValueError(f"Invalid component metadata: {key}")
            hasher = hashlib.sha256()
            size = 0
            with archive.open(name) as stream:
                while True:
                    chunk = stream.read(1024 * 1024)
                    if not chunk:
                        break
                    size += len(chunk)
                    hasher.update(chunk)
            if size != item["bytes"] or hasher.hexdigest() != item["sha256"]:
                raise ValueError(f"Component digest mismatch: {key}")
        if is_v2:
            evidence = manifest["transformationEvidence"]
            copper = seed_input._json(archive.read(COMPONENTS["copperValeSeed"]))
            with zipfile.ZipFile(io.BytesIO(archive.read(COMPONENTS["nonSolDelivery"]))) as delivery:
                report_hash = hashlib.sha256(delivery.read(HISTORICAL_REPORT)).hexdigest()
            if (report_hash != evidence["historicalDensityReportSha256"] or
                    copper["p4OutputSha256"] != evidence["historicalCopperValeP4Sha256"]):
                raise ValueError("Historical transformation evidence mismatch")
        return {
            "packageId": PACKAGE_ID,
            "packageVersion": manifest["packageVersion"],
            "manifestSha256": hashlib.sha256(archive.read(MANIFEST)).hexdigest(),
            "componentsVerified": len(COMPONENTS),
        }


def build_components(input_archive):
    with zipfile.ZipFile(input_archive) as source:
        preserved = {}
        for system in ("alpha-centauri", "barnards-star"):
            plan = seed_input._json(source.read(seed_input.DENSITY + system + ".json"))
            preserved[system] = plan["preservedMarkets"]
    result = subprocess.run(
        ["node", str(ROOT / "scripts/build-seed-components.js")],
        input=_encoded(preserved), stdout=subprocess.PIPE, stderr=subprocess.PIPE,
        cwd=ROOT, check=False,
    )
    if result.returncode:
        raise ValueError("Offline component build failed: " + result.stderr.decode("utf-8", "replace"))
    components = seed_input._json(result.stdout)
    if set(components) != {"sol", "npcs", "copperValeSeed", "copperValeDensity",
                          "legacyMarkets", "stars", "solarSystems"}:
        raise ValueError("Offline component builder returned unexpected components")
    return components


def verify_plan_hashes(input_archive, built):
    sol, copper = built["sol"], built["copperValeSeed"]
    body_ids = [body["id"] for body in sol["bodies"] + copper["bodies"]]
    markets = (sol["markets"] + [copper["market"]] +
               built["copperValeDensity"]["markets"] + built["legacyMarkets"])
    market_ids = [market["marketId"] for market in markets]
    if len(set(body_ids)) != len(body_ids) or len(set(market_ids)) != len(market_ids):
        raise ValueError("Duplicate Sol/Copper Vale/legacy identities")
    protected_bodies, protected_markets = set(body_ids), set(market_ids)
    systems = set()
    process = subprocess.Popen(
        ["node", str(ROOT / "scripts/verify-seed-plan-hashes.js")],
        stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, cwd=ROOT,
    )
    try:
        with zipfile.ZipFile(input_archive) as source:
            for name in source.namelist():
                if not name.endswith(".json") or not name.startswith((seed_input.BULK, seed_input.DENSITY)):
                    continue
                plan = seed_input._json(source.read(name))
                if (isinstance(plan, dict) and plan.get("schemaVersion") in
                        ("non-sol-bulk-hypothetical-v1", "non-sol-market-density-v2") and
                        plan.get("systemId") and plan.get("status") == "ready"):
                    if plan["schemaVersion"] == "non-sol-bulk-hypothetical-v1":
                        systems.add(plan["systemId"])
                        bodies = plan["baseBodies"] + plan["generatedBodies"]
                        if any(body["id"] in protected_bodies for body in bodies):
                            raise ValueError(f"Cross-domain body identity collision: {plan['systemId']}")
                        seed_markets = [plan["market"]]
                    else:
                        seed_markets = plan["markets"]
                    if any(market["marketId"] in protected_markets for market in seed_markets):
                        raise ValueError(f"Cross-domain market identity collision: {plan['systemId']}")
                    process.stdin.write(_encoded(plan))
        process.stdin.close()
        stdout, stderr = process.stdout.read(), process.stderr.read()
        if process.wait():
            raise ValueError("Archived plan verification failed: " + stderr.decode("utf-8", "replace"))
        count = int(stdout.strip())
        if count != 2 * 4843:
            raise ValueError("Archived plan hash coverage mismatch")
        catalog_ids = {system["id"] for system in built["solarSystems"]}
        if catalog_ids != systems | {"sol", "exo-gj-9066"}:
            raise ValueError("Catalog system identities do not match complete seed cohort")
        return count
    except BaseException:
        if process.poll() is None:
            process.kill()
        process.wait()
        raise
    finally:
        for stream in (process.stdin, process.stdout, process.stderr):
            stream.close()


def prepare(input_archive, output, version):
    input_archive, output = Path(input_archive).resolve(), Path(output).resolve()
    if output.name != seed_input.package_filename(version):
        raise ValueError("Output filename must match seed-package-v<version>.zip")
    if output == input_archive:
        raise ValueError("Cannot overwrite accepted input")
    # Reserve exclusively before expensive work; on failure remove only our own file.
    with output.open("xb") as stream:
        try:
            inspection = seed_input.inspect(input_archive)
            built = build_components(input_archive)
            plan_count = verify_plan_hashes(input_archive, built)
            payloads = {key: _encoded(value) for key, value in built.items()}
            policy_path = ROOT / "src/db/service/seed-field-policy.json"
            payloads["fieldPolicy"] = _encoded(seed_input._json(policy_path.read_bytes()))
            files = {
                "exoplanetLicense": "data/LICENSE-exoplanet-catalog.md",
                "exoplanetReferences": "data/exoplanet-references.json",
                "solComets": "data/sol-comets.json",
                "solSatellites": "data/sol-satellites.json",
            }
            for key, filename in files.items():
                payloads[key] = (ROOT / filename).read_bytes()
            # Preserve the source's actual attribution text, rather than inventing citations.
            source = (ROOT / "src/model/sol-system-catalog.js").read_text(encoding="utf-8")
            end = source.index("*/") + 2
            payloads["solSources"] = source[:end].encode("utf-8")
            with zipfile.ZipFile(stream, "w", allowZip64=True) as archive:
                metadata = {}
                for key, name in COMPONENTS.items():
                    if key == "nonSolDelivery":
                        hasher = hashlib.sha256()
                        size = 0
                        with input_archive.open("rb") as source, archive.open(
                                name, "w", force_zip64=True) as target:
                            while True:
                                chunk = source.read(1024 * 1024)
                                if not chunk:
                                    break
                                size += len(chunk)
                                hasher.update(chunk)
                                target.write(chunk)
                        if hasher.hexdigest() != inspection["archiveSha256"]:
                            raise ValueError("Input changed during preparation")
                        metadata[key] = {"path": name, "bytes": size, "sha256": hasher.hexdigest()}
                    else:
                        data = payloads[key]
                        archive.writestr(name, data, compress_type=zipfile.ZIP_DEFLATED)
                        metadata[key] = {
                            "path": name, "bytes": len(data),
                            "sha256": hashlib.sha256(data).hexdigest(),
                        }
                manifest = {
                    "schemaVersion": SCHEMA, "packageId": PACKAGE_ID,
                    "packageVersion": version, "components": metadata,
                }
                archive.writestr(MANIFEST, _encoded(manifest), compress_type=zipfile.ZIP_DEFLATED)
        except BaseException:
            stream.close()
            output.unlink()
            raise
    try:
        result = verify(output)
    except BaseException:
        output.unlink()
        raise
    return {**result, "input": inspection, "planHashesVerified": plan_count,
            "fieldPolicyReview": "complete"}


def add_jax(baseline, output, version):
    """Carry forward a verified full archive, including any v2 transformation evidence."""
    baseline, output = Path(baseline).resolve(), Path(output).resolve()
    if baseline.parent in output.parents or output.name != seed_input.package_filename(version):
        raise ValueError("Use a separate staging directory and the matching versioned filename")
    previous = verify(baseline)
    if version_key(version) <= version_key(previous["packageVersion"]):
        raise ValueError("Choose a higher unused package version")
    with zipfile.ZipFile(baseline) as source:
        raw_manifest = source.read(MANIFEST)
        if hashlib.sha256(raw_manifest).hexdigest() != previous["manifestSha256"]:
            raise ValueError("Baseline changed during preparation")
        manifest = seed_input._json(raw_manifest)

        def read_component(key):
            raw = source.read(COMPONENTS[key])
            if hashlib.sha256(raw).hexdigest() != manifest["components"][key]["sha256"]:
                raise ValueError(f"Baseline component changed during preparation: {key}")
            return raw

        sol = seed_input._json(read_component("sol"))
        npcs = seed_input._json(read_component("npcs"))
        result = subprocess.run(
            ["node", str(ROOT / "scripts/build-seed-components.js"), "jax"],
            input=_encoded(sol["epoch"]), stdout=subprocess.PIPE, stderr=subprocess.PIPE, cwd=ROOT,
        )
        if result.returncode:
            raise ValueError("Jax seed build failed: " + result.stderr.decode("utf-8", "replace"))
        additions = seed_input._json(result.stdout)
        bust, transponder = additions["bust"], additions["transponder"]
        if any(row["npcId"] == bust["npcId"] for row in npcs["busts"] + npcs["owners"]):
            raise ValueError("Jax identity already present; check the selected baseline")
        npcs["busts"].append(bust)
        count = 0
        for market in sol["markets"]:
            for listing in market["shipListings"]:
                if listing["itemId"] != "scavenger-pod":
                    continue
                kit = listing["starterInventory"]
                if any(item["itemType"] == "transponder" for item in kit):
                    raise ValueError("Pod already includes a transponder; review baseline")
                kit.append(transponder)
                count += 1
        if not count:
            raise ValueError("No Sol Scavenger Pod listings found")
        changes = {"sol": _encoded(sol), "npcs": _encoded(npcs)}
        manifest["packageVersion"] = version
        with output.open("xb") as stream:
            try:
                with zipfile.ZipFile(stream, "w") as target:
                    for key, name in COMPONENTS.items():
                        raw = changes[key] if key in changes else read_component(key)
                        if key in changes:
                            manifest["components"][key].update(
                                bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest())
                        target.writestr(zipfile.ZipInfo(name), raw, compress_type=zipfile.ZIP_DEFLATED)
                    target.writestr(zipfile.ZipInfo(MANIFEST), _encoded(manifest),
                                    compress_type=zipfile.ZIP_DEFLATED)
            except BaseException:
                stream.close()
                output.unlink()
                raise
    try:
        checked = verify(output)
    except BaseException:
        output.unlink()
        raise
    return {**checked, "baseline": previous, "podListingsUpdated": count,
            "outputSha256": hashlib.sha256(output.read_bytes()).hexdigest()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    create = commands.add_parser("prepare")
    create.add_argument("--input", type=Path, required=True)
    create.add_argument("--output", type=Path, required=True)
    create.add_argument("--version", required=True)
    jax = commands.add_parser("add-jax")
    jax.add_argument("--baseline", type=Path, required=True)
    jax.add_argument("--output", type=Path, required=True)
    jax.add_argument("--version", required=True)
    check = commands.add_parser("verify")
    check.add_argument("--archive", type=Path, required=True)
    args = parser.parse_args()
    try:
        if args.command == "add-jax":
            result = add_jax(args.baseline, args.output, args.version)
        elif args.command == "prepare":
            result = prepare(args.input, args.output, args.version)
        else:
            result = verify(args.archive)
        print(json.dumps(result, indent=2))
    except (OSError, ValueError, KeyError, TypeError, zipfile.BadZipFile) as error:
        parser.exit(1, f"Seed package failed: {error}\n")


if __name__ == "__main__":
    main()
