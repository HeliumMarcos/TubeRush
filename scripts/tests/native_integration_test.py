"""Regression checks for TubeRush's Android integration. Run with Python + Jinja2."""
import re
from pathlib import Path
import unittest
from xml.etree import ElementTree as ET

from jinja2 import Environment, StrictUndefined

ROOT = Path(__file__).resolve().parents[2]
JAVA = ROOT / "cobalt/android/apk/app/src/main/java/dev/cobalt"
PACKAGE = "io.gh.heliummarcos.tizentube.cobalt"
ANDROID = "{http://schemas.android.com/apk/res/android}"


class NativeIntegration(unittest.TestCase):
    def test_android_identity(self):
        build = (ROOT / "cobalt/android/BUILD.gn").read_text()
        self.assertIn("manifest_package=" + PACKAGE, build)
        self.assertRegex(build, r'if \(build_type == "gold" \|\| [^\n]+\{\s*variables \+= \[ "debuggable=false" \]')
        self.assertGreater(int(re.search(r'version_code = "(\d+)"', build)[1]), 217)
        path = ROOT / "cobalt/shell/android/shell_apk/AndroidManifest.xml.jinja2"
        template = Environment(undefined=StrictUndefined).from_string(path.read_text())
        for config, debug in (("qa", "true"), ("gold", "false")):
            with self.subTest(config=config):
                manifest = ET.fromstring(template.render(
                    manifest_package=PACKAGE, debuggable=debug, build_type=config).strip())
                app = manifest.find("application")
                self.assertEqual(app.get(ANDROID + "label"), "TubeRush")
                self.assertEqual(app.get(ANDROID + "debuggable"), debug)
                self.assertEqual(app.find("profileable") is not None, debug == "true")
                self.assertEqual(app.find("activity").get(ANDROID + "supportsPictureInPicture"), "true")
                self.assertIn(PACKAGE + ".fileprovider",
                              [x.get(ANDROID + "authorities") for x in app.findall("provider")])

    def test_android_resources_are_declared(self):
        shell = ROOT / "cobalt/shell/android"
        build = (shell / "BUILD.gn").read_text()
        for resource in (shell / "java/res").rglob("*"):
            if resource.is_file():
                self.assertIn('"' + resource.relative_to(shell).as_posix() + '"', build)
                if resource.suffix == ".xml":
                    ET.parse(resource)

    def test_flag_names(self):
        java = (JAVA / "util/JavaSwitches.java").read_text()
        flags = (ROOT / "cobalt/android/androidtv_flags.h").read_text()
        names = re.findall(r'out.putIfAbsent\("([^"]+)"', java)
        self.assertEqual(len(names), 7)
        for name in names:
            self.assertIn('"' + name + '"', flags)

    def test_jni_bridge(self):
        java = (JAVA / "coat/BaseStarboardBridge.java").read_text()
        native = (ROOT / "starboard/android/shared/base_starboard_bridge.cc").read_text()
        for method in ("installAppFromURL", "getVersion", "getArchitecture", "getDeviceProfile", "getBrandAndModel",
                       "setFrameRate", "showAlertDialog", "onPrimaryMainFrameNavigationStarted"):
            self.assertRegex(java, r"@CalledByNative\s+protected \w+ " + method + r"\(")
            self.assertIn("Java_BaseStarboardBridge_" + method + "(", native)

    def test_edition_metadata(self):
        source = (ROOT / "cobalt/shell/android/shell_apk/AndroidManifest.xml.jinja2").read_text()
        template = Environment(undefined=StrictUndefined).from_string(source)
        for edition in ("armv7", "arm64", "uhd"):
            manifest = ET.fromstring(template.render(manifest_package=PACKAGE, debuggable="false",
                                                     build_type="gold", tuberush_edition=edition).strip())
            items = manifest.findall("application/meta-data")
            self.assertEqual([item.get(ANDROID + "value") for item in items
                              if item.get(ANDROID + "name") == "tuberush.edition"], [edition])

    def test_source_version(self):
        self.assertIn('#define COBALT_VERSION "27.lts.30"', (ROOT / "cobalt/version.h").read_text())


if __name__ == "__main__":
    unittest.main()
