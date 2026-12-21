"""Verify the accepted non-Sol delivery without extracting it or accessing a database."""

import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import zipfile


MANIFEST = "delivery-manifest.json"
BULK = "artifacts/non-sol-bulk-v1-delivery/"
DENSITY = "artifacts/non-sol-market-density-v2/"
SEMVER = re.compile(
    r"(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)"
    r"(?:-((?:0|[1-9][0-9]*|[0-9A-Za-z-]*[A-Za-z-][0-9A-Za-z-]*)"
    r"(?:\.(?:0|[1-9][0-9]*|[0-9A-Za-z-]*[A-Za-z-][0-9A-Za-z-]*))*))?"
    r"(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?"
)


def package_filename(version):
    if not isinstance(version, str) or not SEMVER.fullmatch(version):
        raise ValueError("Version must be valid semantic versioning")
    return f"seed-package-v{version}.zip"


def _object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"Duplicate JSON key: {key}")
        result[key] = value
    return result


def _json(data):
    def reject_constant(value):
        raise ValueError(f"Invalid JSON number: {value}")
    return json.loads(data, object_pairs_hook=_object, parse_constant=reject_constant)


def _safe(name):
    if (not name or "\\" in name or ":" in name or
            PurePosixPath(name).is_absolute() or
            any(part in ("", ".", "..") for part in name.split("/"))):
        raise ValueError(f"Unsafe archive path: {name}")


def _market(market, system):
    if (not isinstance(market, dict) or not market.get("marketId") or
            market.get("solarSystemId") != system or
            not isinstance(market.get("inventory"), list) or not market["inventory"] or
            not isinstance(market.get("shipListings"), list) or not market["shipListings"] or
            not isinstance(market.get("ledger"), list) or
            not market.get("lastRestockAt")):
        raise ValueError(f"Missing market initialization in {system}")
    item_ids, listing_ids = set(), set()
    for item in market["inventory"]:
        if (not isinstance(item, dict) or not item.get("itemId") or
                item["itemId"] in item_ids or
                any(type(item.get(field)) not in (int, float) or item[field] < 0
                    for field in ("stock", "maxStock", "restockPerInterval")) or
                item["stock"] > item["maxStock"] or
                any(type(item.get(field)) is not bool for field in ("marketCanBuy", "marketCanSell"))):
            raise ValueError(f"Invalid inventory initialization in {system}")
        item_ids.add(item["itemId"])
    for listing in market["shipListings"]:
        if (not isinstance(listing, dict) or
                any(not listing.get(field) for field in
                    ("listingId", "itemId", "shipModel", "displayName", "status", "createdAt")) or
                listing["listingId"] in listing_ids or
                any(type(listing.get(field)) not in (int, float) or listing[field] < 0
                    for field in ("tier", "unitPrice", "quantityAvailable")) or
                not isinstance(listing.get("starterInventory"), list)):
            raise ValueError(f"Invalid ship listing initialization in {system}")
        listing_ids.add(listing["listingId"])


def inspect(archive, expected_count=4843):
    archive = Path(archive)
    with zipfile.ZipFile(archive) as source:
        names = source.namelist()
        if len(names) != len({name.casefold() for name in names}):
            raise ValueError("Duplicate or case-colliding archive entries")
        for name in names:
            _safe(name)
        manifest = _json(source.read(MANIFEST))
        if not isinstance(manifest, dict) or set(names) != set(manifest) | {MANIFEST}:
            raise ValueError("Archive entries do not match delivery manifest")
        bulk, density, market_ids, body_ids, legacy = {}, {}, set(), set(), {}
        for name, metadata in manifest.items():
            if (not isinstance(metadata, dict) or type(metadata.get("bytes")) is not int or
                    metadata["bytes"] < 0 or not isinstance(metadata.get("sha256"), str) or
                    not re.fullmatch(r"[a-f0-9]{64}", metadata["sha256"])):
                raise ValueError(f"Invalid digest metadata: {name}")
            hasher = hashlib.sha256()
            size = 0
            chunks = [] if name.endswith(".json") and (
                name.startswith(BULK) or name.startswith(DENSITY)) else None
            with source.open(name) as stream:
                while True:
                    chunk = stream.read(1024 * 1024)
                    if not chunk:
                        break
                    size += len(chunk)
                    hasher.update(chunk)
                    if chunks is not None:
                        chunks.append(chunk)
            if size != metadata["bytes"] or hasher.hexdigest() != metadata["sha256"]:
                raise ValueError(f"Digest or size mismatch: {name}")
            if chunks is None:
                continue
            plan = _json(b"".join(chunks))
            if not isinstance(plan, dict):
                raise ValueError(f"Invalid JSON object: {name}")
            schema = plan.get("schemaVersion")
            if schema not in ("non-sol-bulk-hypothetical-v1", "non-sol-market-density-v2"):
                continue
            # Aggregate reports share their corresponding plan schemas.
            if name in (BULK + "dry-run.json", BULK + "header.json",
                        DENSITY + "offline-report.json"):
                continue
            system = plan.get("systemId")
            directory = BULK if schema == "non-sol-bulk-hypothetical-v1" else DENSITY
            if (not isinstance(system, str) or not system or name != directory + system + ".json"
                    or system in ("sol", "exo-gj-9066") or plan.get("status") != "ready"):
                raise ValueError(f"Invalid plan identity or status: {name}")
            target = bulk if directory == BULK else density
            if system in target:
                raise ValueError(f"Duplicate system plan: {system}")
            if directory == BULK:
                if (not isinstance(plan.get("baseBodies"), list) or
                        not isinstance(plan.get("generatedBodies"), list) or
                        not plan.get("planSha256")):
                    raise ValueError(f"Invalid bulk plan: {system}")
                for body in plan["baseBodies"] + plan["generatedBodies"]:
                    if (not isinstance(body, dict) or not isinstance(body.get("id"), str) or
                            not body["id"] or body["id"] in body_ids or
                            not isinstance(body.get("spatial"), dict) or
                            body["spatial"].get("solarSystemId") != system):
                        raise ValueError(f"Invalid or duplicate body identity: {system}")
                    body_ids.add(body["id"])
                markets = [plan.get("market")]
                target[system] = plan["planSha256"]
            else:
                if not isinstance(plan.get("markets"), list):
                    raise ValueError(f"Invalid density plan: {system}")
                markets = plan["markets"]
                target[system] = plan.get("baselinePlanSha256")
                preserved = plan.get("preservedMarkets", [])
                if not isinstance(preserved, list):
                    raise ValueError(f"Invalid preserved markets: {system}")
                if preserved:
                    legacy[system] = []
                for market in preserved:
                    if (not isinstance(market, dict) or not market.get("marketId") or
                            market.get("solarSystemId") != system or
                            market["marketId"] in market_ids):
                        raise ValueError(f"Invalid preserved market: {system}")
                    market_ids.add(market["marketId"])
                    legacy[system].append(market["marketId"])
            for market in markets:
                _market(market, system)
                if market["marketId"] in market_ids:
                    raise ValueError(f"Duplicate market ID: {market['marketId']}")
                market_ids.add(market["marketId"])
        if len(bulk) != expected_count or set(bulk) != set(density):
            raise ValueError("Bulk/density cohort mismatch or incomplete cohort")
        for system, digest in bulk.items():
            if density[system] != digest:
                raise ValueError(f"Invalid linked plans: {system}")
        with archive.open("rb") as stream:
            archive_hash = hashlib.file_digest(stream, "sha256").hexdigest()
        return {
            "archiveSha256": archive_hash,
            "verifiedPayloadFiles": len(manifest),
            "bulkPlans": len(bulk),
            "densityPlans": len(density),
            "bodyIds": len(body_ids),
            "marketIds": len(market_ids),
            "legacyMarketsMissingInitialization": legacy,
            "warning": "Digests prove self-consistency, not independent input approval or runtime compatibility.",
        }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", required=True, type=Path)
    args = parser.parse_args()
    try:
        print(json.dumps(inspect(args.archive), indent=2))
    except (OSError, ValueError, KeyError, TypeError, zipfile.BadZipFile) as error:
        parser.exit(1, f"Input verification failed: {error}\n")


if __name__ == "__main__":
    main()
