"""Exercise permission prompts on an isolated, freshly installed CI emulator."""
import re
import subprocess
import time
import xml.etree.ElementTree as ET

package = "app.ledger.personal.dev"


def shell(*args):
    return subprocess.check_output(["adb", "shell", *args], text=True, timeout=35)


def find(label, click=True):
    deadline = time.monotonic() + 65
    labels = []
    while time.monotonic() < deadline:
        time.sleep(1)
        dump = shell("uiautomator", "dump", "/sdcard/ledger-ui.xml")
        if "dumped" not in dump:
            continue
        nodes = ET.fromstring(shell("cat", "/sdcard/ledger-ui.xml"))
        labels = []
        for node in nodes.iter("node"):
            fields = [node.get(k, "") for k in ("text", "content-desc", "resource-id")]
            labels.extend(filter(None, fields[:2]))
            if label in fields or fields[2].endswith("/" + label):
                if click:
                    x, y, right, bottom = map(int, re.findall(r"\d+", node.get("bounds")))
                    shell("input", "tap", str((x + right) // 2), str((y + bottom) // 2))
                print("Reached", label, flush=True)
                return
    raise AssertionError((label, labels))


def granted(permission):
    info = shell("dumpsys", "package", package)
    return "android.permission." + permission + ": granted=true" in info


shell("wm", "size", "1080x2400")
shell("wm", "density", "360")
shell("input", "keyevent", "KEYCODE_WAKEUP")
shell("wm", "dismiss-keyguard")
shell("am", "start", "-W", "-n", package + "/.MainActivity")
find("Get started")
find("Continue", False)
shell("input", "keyevent", "KEYCODE_BACK")
find("Skip setup")
find("Activity")
find("Search transactions", False)
find("Add")
find("Save expense", False)
shell("input", "keyevent", "KEYCODE_BACK")
find("Search transactions", False)
shell("input", "keyevent", "KEYCODE_BACK")
find("Scan")
find("Take photo", False)
assert not granted("CAMERA") and not granted("RECORD_AUDIO")
find("Take photo")
find("permission_deny_button")
find("Choose receipt image", False)
assert not granted("CAMERA")
shell("input", "keyevent", "KEYCODE_BACK")
find("Voice")
find("Start listening")
find("permission_deny_button")
find("Start listening", False)
assert not granted("RECORD_AUDIO")
for name in ("RECORD_AUDIO", "CAMERA"):
    shell("pm", "grant", package, "android.permission." + name)
    assert granted(name)
    shell("pm", "revoke", package, "android.permission." + name)
    assert not granted(name)
print("Android permission checks passed")
