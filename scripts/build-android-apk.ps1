# Builds a release APK (arm64, signed with the debug key) of the mobile app on Windows.
#
# Run it from a plain PowerShell window with VS Code closed: VS Code's ESLint extension keeps
# files in node_modules open, and pnpm cannot replace them while it does (EPERM).
#
#   powershell -ExecutionPolicy Bypass -File scripts\build-android-apk.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

# Leftovers from interrupted installs block the next one.
Get-ChildItem node_modules -Directory -Recurse -Depth 3 -Filter '*_tmp_*' -ErrorAction SilentlyContinue |
  Remove-Item -Recurse -Force

pnpm install
if ($LASTEXITCODE -ne 0) { throw 'pnpm install failed' }

Set-Location apps/mobile
$env:CI = '1'
npx expo prebuild --platform android --clean --no-install
if ($LASTEXITCODE -ne 0) { throw 'expo prebuild failed' }

Set-Location android
$env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
if (-not $env:JAVA_HOME) { $env:JAVA_HOME = 'C:\Program Files\Java\jdk-19' }
$env:NODE_ENV = 'production'
.\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a
if ($LASTEXITCODE -ne 0) { throw 'Gradle build failed' }

$apk = Join-Path (Get-Location) 'app\build\outputs\apk\release\app-release.apk'
Write-Host ''
Write-Host "APK ready: $apk" -ForegroundColor Green
