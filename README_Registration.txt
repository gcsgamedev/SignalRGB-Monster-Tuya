Monster Tuya Registration-only Add-on, phase 2
==============================================
Based on the actual Tapo.js source provided by the user, specifically:
  DiscoveryService.Initialize / Discovered / Update
  service.getController / addController / announceController
  controller object passed to device Initialize
  device.setName / device.addChannel

This revision supersedes the earlier guessed service.addController prototype.
It is designed for testing with SignalRGB 25.8.6, but has not been run inside
that application. It never calls the Python bridge or changes RGB colors.

Expected: two distinct registered devices:
  Light Bar Right
  Light Bar Left

To test:
1. Create a clean GitHub repository, e.g. SignalRGB-Monster-Tuya-Test.
2. Upload MonsterRegistration.js and MonsterRegistration.qml.
3. IMPORTANT: Rename BOTH to Monster.js and Monster.qml so the plugin base
   names match and SignalRGB can discover them as a pair.
4. SignalRGB > Settings > Addons > Add GitHub URL, enter repository URL.
5. Devices > Third Party Services; look for Monster Tuya.
6. Check layout for both devices. No light color should change.
7. If no service appears, check SignalRGB logs, disable/remove the add-on.

Do not upload devices.json, tinytuya.json, or Tuya keys. No Python changes.

Reference: https://github.com/sedbytes/signalrgb-tapo
