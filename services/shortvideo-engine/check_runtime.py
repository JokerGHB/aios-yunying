"""Build/release probe: no customer credentials or external pages are needed."""
import argparse
import json
import platform
import subprocess
import sys
from importlib.metadata import distributions
from pathlib import Path

from patchright.sync_api import sync_playwright
from patchright._impl._driver import compute_driver_executable
import imageio_ffmpeg


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--smoke", action="store_true")
    args = parser.parse_args()
    assert sys.version_info[:2] == (3, 12), "Python 3.12 required"
    import curl_cffi, fastapi, uvicorn, httpx, yaml, tzdata, sqlmodel
    import multipart, openpyxl, execjs, cv2, PIL, numpy, websockets, yt_dlp, xhshow

    node, cli = compute_driver_executable()
    subprocess.run([str(node), "--version"], check=True, capture_output=True)
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    subprocess.run([ffmpeg, "-version"], check=True, capture_output=True)
    with sync_playwright() as p:
        browser_path = p.chromium.executable_path
        assert Path(browser_path).is_file(), "Chromium missing"
        if args.smoke:
            for options in ({"channel": "chromium"}, {}):
                browser = p.chromium.launch(headless=True, **options)
                try:
                    page = browser.new_page()
                    page.set_content("<title>Easywork runtime ready</title>")
                    assert page.title() == "Easywork runtime ready"
                finally:
                    browser.close()
    print(json.dumps({
        "pythonVersion": platform.python_version(), "machine": platform.machine(),
        "artifacts": {"python": sys.executable, "node": str(node), "driverCli": str(cli),
                      "browser": browser_path, "ffmpeg": ffmpeg},
        "dependencies": {d.metadata["Name"]: d.version for d in distributions()},
    }))


if __name__ == "__main__":
    main()
