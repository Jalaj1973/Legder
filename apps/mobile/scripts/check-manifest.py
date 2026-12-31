"""Validate the final release permissions, including library contributions."""
import sys
import xml.etree.ElementTree as ET

root = ET.parse(sys.argv[1]).getroot()
android = "{http://schemas.android.com/apk/res/android}"
permissions = {p.get(android+"name"): p.get(android+"maxSdkVersion")
               for p in root if p.tag.startswith("uses-permission")}
print("Release permissions", permissions)
for name in ["INTERNET", "CAMERA", "RECORD_AUDIO"]:
    assert permissions["android.permission."+name] is None, name
for name in ["SYSTEM_ALERT_WINDOW", "VIBRATE", "READ_EXTERNAL_STORAGE",
             "USE_BIOMETRIC", "USE_FINGERPRINT", "READ_MEDIA_IMAGES", "READ_MEDIA_VIDEO", "READ_MEDIA_AUDIO",
             "MANAGE_EXTERNAL_STORAGE", "READ_CONTACTS", "READ_SMS", "ACCESS_FINE_LOCATION",
             "ACCESS_COARSE_LOCATION", "POST_NOTIFICATIONS", "QUERY_ALL_PACKAGES"]:
    assert "android.permission."+name not in permissions, name
assert permissions.get("android.permission.WRITE_EXTERNAL_STORAGE", "28") == "28"
assert root.find("application").get(android+"allowBackup") == "false"
assert int(root.find("uses-sdk").get(android+"targetSdkVersion")) >= 36
for feature in ("camera", "camera.autofocus", "microphone"):
    assert any(f.get(android+"name") == "android.hardware."+feature and
               f.get(android+"required") == "false" for f in root.findall("uses-feature")), feature
