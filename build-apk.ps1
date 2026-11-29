# Builds an installable Android APK on this machine. No Expo account or cloud service needed.
#
# Usage:  powershell -ExecutionPolicy Bypass -File build-apk.ps1
# Output: Sculpt.apk in this folder.
#
# Needs JDK 17 in %USERPROFILE%\.jdks and the Android SDK in %LOCALAPPDATA%\Android\Sdk.
# The APK is signed with the debug key: fine for installing on your own phones,
# not accepted by the Play Store. A store release needs its own keystore.

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$jdk = Get-ChildItem "$env:USERPROFILE\.jdks" -Directory -Filter 'jdk-17*' | Select-Object -First 1
if (-not $jdk) { throw 'JDK 17 not found in %USERPROFILE%\.jdks' }
$env:JAVA_HOME = $jdk.FullName
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
if (-not (Test-Path "$env:ANDROID_HOME\platform-tools")) { throw 'Android SDK not found in %LOCALAPPDATA%\Android\Sdk' }
$env:NODE_ENV = 'production'

# The android folder is generated from app.json. Prebuild runs every time so changes to app.json,
# such as the app name, reach the native project.
$env:CI = '1'
npx expo prebuild --platform android
if ($LASTEXITCODE -ne 0) { throw 'expo prebuild failed' }

# Phones use ARM. The x86 builds only matter for emulators and double the build time.
& android\gradlew.bat -p android assembleRelease '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a' --max-workers=4 --console=plain
if ($LASTEXITCODE -ne 0) { throw "Gradle build failed with exit code $LASTEXITCODE" }

Copy-Item 'android\app\build\outputs\apk\release\app-release.apk' 'Sculpt.apk' -Force
$apk = Get-Item 'Sculpt.apk'
'Built {0} ({1:N1} MB)' -f $apk.FullName, ($apk.Length / 1MB)
