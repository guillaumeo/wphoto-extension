#!/usr/bin/env python3
"""Build a clean release zip for wphoto-extension from manifest.json."""

import argparse
import json
import os
import sys
import zipfile

FORBIDDEN_SUFFIXES = (".png", ".svg", ".ico", ".onnx", ".wasm", ".pem")


def collect_files(ext_dir):
    manifest_path = os.path.join(ext_dir, "manifest.json")
    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    rel_files = ["manifest.json"]
    if os.path.isfile(os.path.join(ext_dir, "LICENSE")):
        rel_files.append("LICENSE")

    sw = manifest.get("background", {}).get("service_worker")
    if sw:
        rel_files.append(sw)
    for cs in manifest.get("content_scripts", []):
        rel_files.extend(cs.get("js", []))
        rel_files.extend(cs.get("css", []))

    seen = set()
    ordered = []
    for rel in rel_files:
        norm = rel.replace("\\", "/")
        if norm in seen:
            continue
        seen.add(norm)
        full = os.path.join(ext_dir, norm)
        if not os.path.isfile(full):
            raise FileNotFoundError(f"Missing declared file: {norm}")
        if norm.endswith(FORBIDDEN_SUFFIXES):
            raise ValueError(f"Forbidden asset in package: {norm}")
        ordered.append(norm)

    return manifest.get("version", "0.0.0"), ordered


def build_zip(ext_dir, out_path=None, clean=True):
    ext_dir = os.path.abspath(ext_dir)
    version, rel_files = collect_files(ext_dir)

    dist_dir = os.path.join(ext_dir, "dist")
    if out_path is None:
        os.makedirs(dist_dir, exist_ok=True)
        out_path = os.path.join(dist_dir, f"wphoto-extension-v{version}.zip")
    else:
        out_path = os.path.abspath(out_path)
        os.makedirs(os.path.dirname(out_path), exist_ok=True)

    if clean and os.path.isdir(dist_dir):
        for fn in os.listdir(dist_dir):
            if fn.startswith("wphoto-extension-v") and fn.endswith(".zip"):
                target = os.path.join(dist_dir, fn)
                if os.path.abspath(target) != out_path:
                    os.remove(target)

    if os.path.exists(out_path):
        os.remove(out_path)

    with zipfile.ZipFile(out_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for rel in rel_files:
            zf.write(os.path.join(ext_dir, rel), arcname=rel)

    size = os.path.getsize(out_path)
    print(f"Built {out_path} ({len(rel_files)} files, {size} bytes)")
    return out_path


def main():
    parser = argparse.ArgumentParser(description="Package wphoto-extension zip from manifest.json")
    parser.add_argument("ext_dir", nargs="?", default=".", help="Extension root directory")
    parser.add_argument("--out", default=None, help="Output zip file path")
    parser.add_argument("--no-clean", action="store_true", help="Do not delete older dist/*.zip files")
    args = parser.parse_args()

    try:
        build_zip(args.ext_dir, out_path=args.out, clean=not args.no_clean)
    except Exception as exc:
        print(f"Error: {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
