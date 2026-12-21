"""Build a complete, offline planet-classification seed package from an existing package."""

import argparse
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import zipfile


ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("seed_package", ROOT / "scripts/prepare-seed-package.py")
seed_package = importlib.util.module_from_spec(spec)
spec.loader.exec_module(seed_package)
seed_input = seed_package.seed_input


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
            + "\n").encode("utf-8")


def digest(value):
    return hashlib.sha256(value).hexdigest()


class Transformer:
    def __init__(self):
        self.process = subprocess.Popen(
            ["node", str(ROOT / "scripts/classify-planet-seed.js")],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            cwd=ROOT, text=True, encoding="utf-8",
        )

    def transform(self, kind, value, baseline=None):
        request = json.dumps({"kind": kind, "value": value, "baseline": baseline},
                             ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        self.process.stdin.write(request + "\n")
        self.process.stdin.flush()
        line = self.process.stdout.readline()
        if not line:
            raise ValueError("Planet seed transformation failed: " + self.process.stderr.read())
        return seed_input._json(line)

    def close(self):
        self.process.stdin.close()
        if self.process.wait():
            raise ValueError("Planet seed transformation failed: " + self.process.stderr.read())
        self.process.stdout.close()
        self.process.stderr.close()


def check_bodies(old, new, counts):
    if len(old) != len(new):
        raise ValueError("Body count changed during classification")
    for before, after in zip(old, new):
        if before.get("bodyType") != "planet":
            if before != after:
                raise ValueError("Non-planet body changed: " + str(before.get("id")))
            continue
        excluded = {"planetType", "universeMetadata"}
        if ({k: v for k, v in before.items() if k not in excluded} !=
                {k: v for k, v in after.items() if k not in excluded}):
            raise ValueError("Planet fields changed beyond classification: " + str(before.get("id")))
        if before.get("planetType") is not None and before["planetType"] != after.get("planetType"):
            raise ValueError("Existing planetType changed: " + str(before.get("id")))
        if not isinstance(after.get("planetType"), str) or not after["planetType"]:
            raise ValueError("Missing new planetType: " + str(before.get("id")))
        previous = before.get("universeMetadata")
        updated = after.get("universeMetadata")
        if previous is not None:
            old_meta = {k: v for k, v in previous.items() if k != "provenance"}
            new_meta = {k: v for k, v in updated.items() if k != "provenance"}
            old_prov = previous["provenance"]
            new_prov = updated["provenance"]
            if (old_meta != new_meta or
                    {k: v for k, v in old_prov.items() if k != "fieldSources"} !=
                    {k: v for k, v in new_prov.items() if k != "fieldSources"} or
                    any(entry not in new_prov["fieldSources"] for entry in old_prov["fieldSources"])):
                raise ValueError("Existing provenance changed: " + str(before.get("id")))
        fields = updated["provenance"]["fieldSources"]
        if not all(any(entry.get("field") == name for entry in fields)
                   for name in ("surfaceArchetype", "planetType")):
            raise ValueError("Missing field provenance: " + str(before.get("id")))
        counts["planets"] += 1
        if before.get("planetType") is None:
            counts["filled"] += 1
        if after["planetType"] == "unclassified":
            counts["unclassified"] += 1


def transform_delivery(data, transformer, counts):
    result = io.BytesIO()
    with zipfile.ZipFile(io.BytesIO(data)) as source, zipfile.ZipFile(result, "w") as target:
        manifest = seed_input._json(source.read(seed_input.MANIFEST))
        report_raw = source.read(seed_package.HISTORICAL_REPORT)
        report = seed_input._json(report_raw)
        report_plans = {entry["systemId"]: entry["planSha256"] for entry in report["artifacts"]}
        if len(report_plans) != len(report["artifacts"]):
            raise ValueError("Duplicate historical density report system")
        bulk, density = {}, {}
        output_manifest = {}
        for info in source.infolist():
            if info.filename == seed_input.MANIFEST:
                continue
            raw = source.read(info.filename)
            if info.filename.startswith(seed_input.BULK) and info.filename.endswith(".json"):
                plan = seed_input._json(raw)
                if plan.get("schemaVersion") == "non-sol-bulk-hypothetical-v1" and plan.get("status") == "ready":
                    updated = transformer.transform("bulk", plan)
                    check_bodies(plan["baseBodies"], updated["baseBodies"], counts)
                    check_bodies(plan["generatedBodies"], updated["generatedBodies"], counts)
                    bulk[plan["systemId"]] = updated["planSha256"]
                    raw = encoded(updated)
            elif info.filename.startswith(seed_input.DENSITY) and info.filename.endswith(".json"):
                plan = seed_input._json(raw)
                if plan.get("schemaVersion") == "non-sol-market-density-v2" and plan.get("status") == "ready":
                    if report_plans.get(plan["systemId"]) != plan["planSha256"]:
                        raise ValueError("Historical report does not match baseline density plan: " +
                                         plan["systemId"])
                    density[info.filename] = (info, plan)
                    continue
            if info.filename not in manifest:
                raise ValueError("Unexpected original delivery entry: " + info.filename)
            target.writestr(info, raw)
            output_manifest[info.filename] = {"bytes": len(raw), "sha256": digest(raw)}
        for name, (info, plan) in density.items():
            updated = transformer.transform("density", plan, bulk[plan["systemId"]])
            raw = encoded(updated)
            target.writestr(info, raw)
            output_manifest[name] = {"bytes": len(raw), "sha256": digest(raw)}
        if len(bulk) != 4843 or len(density) != len(bulk) or len(report_plans) != len(density):
            raise ValueError("Unexpected bulk or density cohort size")
        if set(output_manifest) != set(manifest):
            raise ValueError("Delivery entry set changed")
        target.writestr(seed_input.MANIFEST, encoded(output_manifest), compress_type=zipfile.ZIP_DEFLATED)
    return result.getvalue(), digest(report_raw)


def build(baseline, output, version):
    baseline, output = Path(baseline).resolve(), Path(output).resolve()
    if output.name != seed_input.package_filename(version) or baseline == output:
        raise ValueError("Invalid output filename or baseline collision")
    if output.exists():
        raise ValueError("Output already exists; existing packages must not be overwritten")
    baseline_sha256 = digest(baseline.read_bytes())
    verification = seed_package.verify(baseline)
    if seed_package.version_key(verification["packageVersion"]) >= seed_package.version_key(version):
        raise ValueError("Candidate version must be newer than the verified baseline")
    transformer = Transformer()
    counts = {"planets": 0, "filled": 0, "unclassified": 0}
    try:
        with zipfile.ZipFile(baseline) as source:
            manifest = seed_input._json(source.read(seed_package.MANIFEST))
            sol = seed_input._json(source.read(seed_package.COMPONENTS["sol"]))
            copper = seed_input._json(source.read(seed_package.COMPONENTS["copperValeSeed"]))
            copper_density = seed_input._json(source.read(seed_package.COMPONENTS["copperValeDensity"]))
            new_sol = transformer.transform("sol", sol)
            new_copper = transformer.transform("copper", copper)
            new_copper_density = transformer.transform("copper-density", copper_density,
                                                       new_copper["planSha256"])
            check_bodies(sol["bodies"], new_sol["bodies"], counts)
            check_bodies(copper["bodies"], new_copper["bodies"], counts)
            delivery, report_sha256 = transform_delivery(
                source.read(seed_package.COMPONENTS["nonSolDelivery"]), transformer, counts)
            replacements = {
                "nonSolDelivery": delivery,
                "sol": encoded(new_sol),
                "copperValeSeed": encoded(new_copper),
                "copperValeDensity": encoded(new_copper_density),
            }
            transformer.close()
            if digest(baseline.read_bytes()) != baseline_sha256:
                raise ValueError("Baseline package changed during transformation")
            with output.open("xb") as stream:
                try:
                    with zipfile.ZipFile(stream, "w", allowZip64=True) as target:
                        components = {}
                        for key, name in seed_package.COMPONENTS.items():
                            raw = replacements[key] if key in replacements else source.read(name)
                            target.writestr(name, raw, compress_type=zipfile.ZIP_DEFLATED)
                            components[key] = {"path": name, "bytes": len(raw), "sha256": digest(raw)}
                        target.writestr(seed_package.MANIFEST, encoded({
                            "schemaVersion": "stellar-seed-package-v2",
                            "packageId": manifest["packageId"],
                            "packageVersion": version,
                            "components": components,
                            "transformationEvidence": {
                                "policy": "planet-physical-family-v1",
                                "baselinePackageVersion": manifest["packageVersion"],
                                "baselineManifestSha256": verification["manifestSha256"],
                                "baselinePackageSha256": baseline_sha256,
                                "historicalDensityReportSha256": report_sha256,
                                "historicalCopperValeP4Sha256": copper["p4OutputSha256"],
                                "historicalEvidenceScope": seed_package.EVIDENCE_SCOPE,
                            },
                        }), compress_type=zipfile.ZIP_DEFLATED)
                except BaseException:
                    stream.close()
                    output.unlink()
                    raise
    finally:
        if transformer.process.poll() is None:
            transformer.process.kill()
            transformer.process.wait()
    try:
        result = seed_package.verify(output)
    except BaseException:
        output.unlink()
        raise
    return {"baseline": verification, "candidate": result, "counts": counts,
            "outputSha256": digest(output.read_bytes())}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--version", required=True)
    args = parser.parse_args()
    try:
        print(json.dumps(build(args.baseline, args.output, args.version), indent=2))
    except (OSError, ValueError, KeyError, TypeError, zipfile.BadZipFile) as error:
        parser.exit(1, f"Planet seed package failed: {error}\n")


if __name__ == "__main__":
    main()
