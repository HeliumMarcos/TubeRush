"""Prepare a dedicated Cobalt checkout and build one TubeRush Android edition."""
import argparse
import hashlib
from pathlib import Path
import re
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
UPSTREAM = "bfcce9d91fc7c9da5083a071314d27be49874031"
PATCH = ROOT / "scripts/cobalt-27.lts.30-blink.patch"


def git(root, *args):
    return subprocess.check_output(["git", *args], cwd=root)


def tree(root):
    entries = git(root, "ls-tree", "-r", "HEAD", "--", "cobalt", "starboard")
    return {path: meta for meta, path in
            (line.split("\t", 1) for line in entries.decode().splitlines())}


def overlay(src):
    if git(src, "rev-parse", "HEAD").decode().strip() != UPSTREAM:
        raise SystemExit("Expected a separate youtube/cobalt checkout at " + UPSTREAM)
    if git(ROOT, "status", "--porcelain", "--", "cobalt", "starboard", str(PATCH)):
        raise SystemExit("Commit local engine and Blink changes before building.")
    baseline = tree(src)
    candidate = tree(ROOT)
    if baseline.keys() - candidate.keys():
        raise SystemExit("Incomplete TubeRush source tree")
    updates = {}
    for path, entry in candidate.items():
        if baseline.get(path) == entry:
            continue
        if not entry.startswith("100644 blob "):
            raise SystemExit("Unexpected mode: " + path)
        new = git(ROOT, "cat-file", "blob", entry.split()[-1])
        dest = src / path
        if dest.is_symlink() or not dest.resolve().is_relative_to(src):
            raise SystemExit("Unsafe output path: " + path)
        if dest.exists():
            old = dest.read_bytes()
            if old == new:
                continue
            if path not in baseline or old != git(src, "show", "HEAD:" + path):
                raise SystemExit("Refusing to replace local changes: " + path)
        elif path in baseline:
            raise SystemExit("Missing upstream file: " + path)
        updates[dest] = new
    patch = ["git", "apply", "--whitespace=nowarn"]
    applied = subprocess.run(patch + ["--reverse", "--check", str(PATCH)],
                             cwd=src, stderr=subprocess.DEVNULL).returncode == 0
    if not applied:
        subprocess.run(patch + ["--check", str(PATCH)], cwd=src, check=True)
        subprocess.run(patch + [str(PATCH)], cwd=src, check=True)
    for dest, content in updates.items():
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(content)
    print(f"TubeRush overlay: {len(updates)} files updated. Blink patch verified.")


def verify_branding(archive):
    resources = ROOT / "cobalt/shell/android/java/res"
    for density in ("mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"):
        for kind, name in (("mipmap", "ic_app"), ("drawable", "app_banner")):
            src = resources / f"{kind}-{density}" / f"{name}.png"
            folder = "drawable" if (kind, density) == ("drawable", "mdpi") else f"{kind}-{density}-v4"
            if archive.read(f"res/{folder}/{name}") != src.read_bytes():
                raise SystemExit(f"Incorrect TubeRush artwork: {src}")


EDITIONS = {
    "uhd": ("android-arm", "armeabi-v7a", 34, "TubeRush-4k-a14-v7.apk"),
    "armv7": ("android-arm", "armeabi-v7a", 29, "TubeRush-armv7.apk"),
    "arm64": ("android-arm64", "arm64-v8a", 29, "TubeRush-arm64.apk"),
}


def verify(apk, edition="armv7"):
    _, abi, _, _ = EDITIONS[edition]
    with zipfile.ZipFile(apk) as archive:
        verify_branding(archive)
        libs = [name for name in archive.namelist() if name.startswith("lib/") and name.endswith(".so")]
        if {name.split("/")[1] for name in libs} != {abi}:
            raise SystemExit(f"Expected only {abi} libraries")
        for name in libs:
            with archive.open(name) as stream:
                header = stream.read(64)
                wide = abi == "arm64-v8a"
                if header[:6] != (b"\x7fELF\x02\x01" if wide else b"\x7fELF\x01\x01") or (
                        header[18:20] != (b"\xb7\x00" if wide else b"\x28\x00")):
                    raise SystemExit(f"Incorrect ELF for {name}")
                if wide:
                    stream.seek(int.from_bytes(header[32:40], "little"))
                    for _ in range(int.from_bytes(header[56:58], "little")):
                        ph = stream.read(int.from_bytes(header[54:56], "little"))
                        if int.from_bytes(ph[:4], "little") == 1 and int.from_bytes(ph[48:56], "little") < 16384:
                            raise SystemExit(f"Unaligned ARM64 load segment in {name}")
        lib = archive.read(f"lib/{abi}/libchrobalt.so")
        if archive.testzip() is not None:
            raise SystemExit("Corrupt APK")
    versions = set(re.findall(rb"27\.lts\.\d+", lib))
    if versions != {b"27.lts.30"}:
        raise SystemExit(f"Unexpected native Cobalt version: {versions}")
    if b"HeliumMarcos/TubeRush@ac9df922ace0cce6333e6418bf22dd96a43e8b37/u.js" not in lib:
        raise SystemExit("Missing pinned TubeRush userscript")
    print(hashlib.sha256(apk.read_bytes()).hexdigest(), apk.name)


def verify_debug_mode(src, apk, config, edition):
    aapt = src / "third_party/android_sdk/public/build-tools/36.0.0/aapt2"
    lines = subprocess.check_output([str(aapt), "dump", "badging", str(apk)]).splitlines()
    if not any(line.startswith(b"package: name='io.gh.heliummarcos.tizentube.cobalt'") for line in lines):
        raise SystemExit("Missing TubeRush package in compiled manifest")
    sdk = EDITIONS[edition][2]
    if f"minSdkVersion:'{sdk}'".encode() not in lines:
        raise SystemExit(f"Expected minimum SDK {sdk}")
    xml = subprocess.check_output([str(aapt), "dump", "xmltree", str(apk), "--file", "AndroidManifest.xml"]).decode()
    if not re.search(r'tuberush\.edition"[^\n]*\n[^\n]*="'+edition+'"', xml):
        raise SystemExit("Wrong Android edition metadata")
    if (b"application-debuggable" in lines) != (config == "qa"):
        raise SystemExit(f"Unexpected Android debugging setting for {config}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("src", type=Path, help="dedicated, synced upstream src directory")
    parser.add_argument("--prepare-only", action="store_true")
    parser.add_argument("--edition", choices=EDITIONS, default="armv7")
    parser.add_argument("--config", choices=("qa", "gold"), default="qa")
    parser.add_argument("-j", type=int, default=6)
    args = parser.parse_args()
    src = args.src.resolve()
    overlay(src)
    if args.prepare_only:
        return
    platform, _, _, filename = EDITIONS[args.edition]
    out = "out/" + platform + "_" + args.config
    subprocess.run(["python3", "cobalt/build/gn.py", "-p", platform,
                    "-c", args.config, "--no-rbe"], cwd=src, check=True)
    if args.edition == "uhd":
        with (src / out / "args.gn").open("a", encoding="utf-8") as f:
            f.write("tuberush_uhd = true\n")
        subprocess.run(["gn", "gen", out], cwd=src, check=True)
    subprocess.run(["autoninja", "-C", out, "-j", str(args.j),
                    "cobalt/android:cobalt_apk"], cwd=src, check=True)
    apk = src / out / "apks/Cobalt.apk"
    verify(apk, args.edition)
    verify_debug_mode(src, apk, args.config, args.edition)
    # ARMv7 profiles share object files. Preserve each unsigned artifact separately.
    destination = src / out / "apks" / filename
    import shutil
    shutil.copyfile(apk, destination)
    print("Unsigned:", destination)


if __name__ == "__main__":
    main()
