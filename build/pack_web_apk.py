#!/usr/bin/env python3
"""Replace only the WebView assets in the archived APK shell.

Native resources, manifest, and classes.dex are preserved verbatim. The output is
unsigned; build/sign_web_apk.mjs adds v1/v2/v3 signatures afterwards.
"""
from __future__ import annotations

import argparse
import struct
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile, ZipInfo

BASE_APK_ENTRY = "Repet11.apk"
KEYSTORE_ENTRY = "build/release.keystore"
ASSET_PREFIX = "assets/www/"
IMMUTABLE_ENTRIES = ("AndroidManifest.xml", "classes.dex", "resources.arsc")


def _copy_info(old: ZipInfo) -> ZipInfo:
    info = ZipInfo(old.filename, date_time=old.date_time)
    info.compress_type = old.compress_type
    info.create_system = old.create_system
    info.create_version = old.create_version
    info.extract_version = old.extract_version
    info.external_attr = old.external_attr
    info.internal_attr = old.internal_attr
    info.comment = old.comment
    # Old APK extras may contain offsets or signatures that are no longer valid.
    info.extra = b""
    return info


def _align_resources(info: ZipInfo, output: ZipFile) -> None:
    """Add a valid Android padding field so stored resources.arsc is 4-byte aligned."""
    offset = output.fp.tell()
    data_offset = offset + 30 + len(info.filename.encode("utf-8"))
    if data_offset % 4 == 0:
        return
    payload_size = (-(data_offset + 4)) % 4
    # 0xD935 is the alignment padding extra-field ID used by zipalign.
    info.extra = struct.pack("<HH", 0xD935, payload_size) + (b"\0" * payload_size)


def build_unsigned(archive_path: Path, assets_dir: Path, unsigned_path: Path, keystore_path: Path) -> None:
    assets = sorted(path for path in assets_dir.iterdir() if path.is_file())
    if not assets:
        raise ValueError(f"No WebView assets found in {assets_dir}")

    unsigned_path.parent.mkdir(parents=True, exist_ok=True)
    keystore_path.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(archive_path, "r") as package:
        base_apk = package.read(BASE_APK_ENTRY)
        keystore = package.read(KEYSTORE_ENTRY)

    base_path = unsigned_path.with_suffix(".base.apk")
    base_path.write_bytes(base_apk)
    keystore_path.write_bytes(keystore)

    inserted_assets = False
    with ZipFile(base_path, "r") as source, ZipFile(unsigned_path, "w", allowZip64=True) as output:
        output.comment = source.comment
        for old in source.infolist():
            if old.filename.startswith("META-INF/"):
                continue  # signatures must be regenerated after replacing assets
            if old.filename.startswith(ASSET_PREFIX):
                if not inserted_assets:
                    for path in assets:
                        info = ZipInfo(ASSET_PREFIX + path.name, date_time=old.date_time)
                        info.compress_type = ZIP_DEFLATED
                        info.create_system = 3
                        info.external_attr = 0o100644 << 16
                        output.writestr(info, path.read_bytes(), compresslevel=9)
                    inserted_assets = True
                continue

            data = source.read(old.filename)
            info = _copy_info(old)
            if old.filename == "resources.arsc":
                info.compress_type = ZIP_STORED
                _align_resources(info, output)
            output.writestr(info, data, compress_type=info.compress_type, compresslevel=9)

        if not inserted_assets:
            raise ValueError(f"The base APK has no {ASSET_PREFIX} entries to replace")

    # Fail early if the input archive, generated APK, or asset set is inconsistent.
    with ZipFile(base_path, "r") as original, ZipFile(unsigned_path, "r") as result:
        broken = result.testzip()
        if broken:
            raise ValueError(f"Corrupt ZIP entry in unsigned APK: {broken}")
        for name in IMMUTABLE_ENTRIES:
            if result.read(name) != original.read(name):
                raise ValueError(f"Native APK entry changed unexpectedly: {name}")
        embedded = {
            name.removeprefix(ASSET_PREFIX)
            for name in result.namelist()
            if name.startswith(ASSET_PREFIX)
        }
        expected = {path.name for path in assets}
        if embedded != expected:
            raise ValueError(f"Web asset mismatch: missing={expected - embedded}, extra={embedded - expected}")
        resource = result.getinfo("resources.arsc")
        data_offset = resource.header_offset + 30 + len(resource.filename.encode("utf-8")) + len(resource.extra)
        if resource.compress_type != ZIP_STORED or data_offset % 4:
            raise ValueError(f"resources.arsc is not 4-byte aligned (offset={data_offset})")

    base_path.unlink()
    print(f"Unsigned APK prepared: {unsigned_path} ({len(assets)} web assets; native shell preserved)")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="baseline ZIP containing Repet11.apk and the keystore")
    parser.add_argument("assets", type=Path, help="app/assets/www source directory")
    parser.add_argument("unsigned_apk", type=Path)
    parser.add_argument("keystore_out", type=Path, help="temporary path for the extracted signing keystore")
    args = parser.parse_args()
    build_unsigned(args.archive, args.assets, args.unsigned_apk, args.keystore_out)


if __name__ == "__main__":
    main()
