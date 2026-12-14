import importlib.util
import struct
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SCRIPT = Path(__file__).with_name("ply_to_splat.py")
HEADER = b"""ply
format binary_little_endian 1.0
element vertex {count}
property float x
property float y
property float z
property float f_dc_0
property float f_dc_1
property float f_dc_2
property float opacity
property float scale_0
property float scale_1
property float scale_2
property float rot_0
property float rot_1
property float rot_2
property float rot_3
end_header
"""


def make_ply(path, rows):
    with path.open("wb") as stream:
        stream.write(HEADER.replace(b"{count}", str(len(rows)).encode()))
        for row in rows:
            stream.write(struct.pack("<14f", *row))


class ExportSafetyTest(unittest.TestCase):
    def test_invalid_options_fail_before_loading_input(self):
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp) / "scene.splat"
            invalid = (
                ("--max-splats", "-1"),
                ("--crop-box", "2", "1", "0", "1", "0", "1"),
                ("--crop-box", "0", "1", "0", "nan", "0", "1"),
            )
            for args in invalid:
                result = subprocess.run(
                    [sys.executable, str(SCRIPT), str(Path(tmp) / "missing.ply"), str(output), *args],
                    capture_output=True,
                    text=True,
                )
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("error:", result.stderr)
                self.assertNotIn("No such file", result.stderr)

    def test_empty_or_invalid_selection_preserves_existing_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            source, output = Path(tmp) / "input.ply", Path(tmp) / "scene.splat"
            output.write_bytes(b"previous valid scene")
            make_ply(source, [(0.0,) * 14])
            for args in (("--crop-box", "10", "11", "10", "11", "10", "11"), ()):
                if args:
                    make_ply(source, [(0.0,) * 14])
                else:
                    make_ply(source, [(float("nan"),) + (0.0,) * 13])
                result = subprocess.run(
                    [sys.executable, str(SCRIPT), str(source), str(output), *args],
                    capture_output=True,
                )
                self.assertNotEqual(result.returncode, 0)
                self.assertEqual(output.read_bytes(), b"previous valid scene")
            self.assertEqual(list(Path(tmp).glob(".scene.splat.*")), [])

    def test_successful_export_replaces_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            source, output = Path(tmp) / "input.ply", Path(tmp) / "scene.splat"
            make_ply(source, [(0.0,) * 14])
            output.write_bytes(b"old")
            output.chmod(0o640)
            subprocess.run([sys.executable, str(SCRIPT), str(source), str(output)], check=True)
            self.assertEqual(output.stat().st_size, 32)
            self.assertEqual(output.stat().st_mode & 0o777, 0o640)

    def test_overflowing_scale_preserves_existing_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            source, output = Path(tmp) / "input.ply", Path(tmp) / "scene.splat"
            row = [0.0] * 14
            row[8] = 1000.0
            make_ply(source, [row])
            output.write_bytes(b"previous valid scene")
            result = subprocess.run(
                [sys.executable, str(SCRIPT), str(source), str(output)],
                capture_output=True,
            )
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(output.read_bytes(), b"previous valid scene")

    def test_replace_failure_preserves_output_and_removes_temp(self):
        spec = importlib.util.spec_from_file_location("ply_to_splat", SCRIPT)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        with tempfile.TemporaryDirectory() as tmp:
            source, output = Path(tmp) / "input.ply", Path(tmp) / "scene.splat"
            make_ply(source, [(0.0,) * 14])
            output.write_bytes(b"previous valid scene")
            with patch.object(sys, "argv", [str(SCRIPT), str(source), str(output)]):
                with patch.object(module.os, "replace", side_effect=OSError("simulated")):
                    with self.assertRaisesRegex(OSError, "simulated"):
                        module.main()
            self.assertEqual(output.read_bytes(), b"previous valid scene")
            self.assertEqual(list(Path(tmp).glob(".scene.splat.*")), [])


if __name__ == "__main__":
    unittest.main()
