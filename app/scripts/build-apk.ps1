# Builds the GymRecord APK for Android phones, signed with GymRecord's own release key.
# Run from app/:  powershell -ExecutionPolicy Bypass -File scripts/build-apk.ps1
# Needs: the Android SDK command-line tools in %LOCALAPPDATA%\Android\Sdk (or ANDROID_HOME), a JDK
# (JAVA_HOME), and the signing folder from _shared/tech-stack.md ("Android APK"). The APK lands in
# dist/GymRecord-<version>.apk. android/ is regenerated each time and never committed.
param(
  [string]$SigningProperties = (Join-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent | Split-Path -Parent) 'gymrecord-signing\gymrecord-signing.properties'),
  # 32- and 64-bit ARM: every real Android phone. x86 is only for emulators.
  [string]$Architectures = 'armeabi-v7a,arm64-v8a',
  # The native (C++) build repeats the project's full path twice in its file paths, which passes
  # Windows' 260-character limit from D:\Projects\gym-tracker\app. So the build runs on a copy of
  # app/ at a short path, kept between builds so later ones are faster.
  [string]$BuildDir = (Join-Path (Split-Path $PSScriptRoot -Qualifier) '\gr\app')
)
$ErrorActionPreference = 'Stop'
$source = Split-Path $PSScriptRoot -Parent

# ---- Copy app/ to the short build folder ----
# Generated folders stay out: android/ (made by prebuild), dist/, .expo/, and C++ build folders.
New-Item -ItemType Directory -Force $BuildDir | Out-Null
robocopy $source $BuildDir /MIR /XD (Join-Path $source 'android') (Join-Path $source 'dist') (Join-Path $source '.expo') (Join-Path $BuildDir 'android') (Join-Path $BuildDir 'dist') '.cxx' /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw "Copying app/ to $BuildDir failed (robocopy $LASTEXITCODE)" }
$app = $BuildDir
Set-Location $app

# ---- Android SDK: the packages React Native asks for, installed with the Android CLI ----
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$androidCli = Join-Path $env:ANDROID_HOME 'cmdline-tools\latest\bin\android.exe'
if (-not (Test-Path $androidCli)) { throw "Android SDK command-line tools not found at $androidCli" }
$versions = @{}
Get-Content node_modules/react-native/gradle/libs.versions.toml | Where-Object { $_ -match '^(compileSdk|buildTools|ndkVersion)\s*=\s*"([^"]+)"' } | ForEach-Object {
  $versions[$Matches[1]] = $Matches[2]
}
$packages = @{
  "platforms\android-$($versions.compileSdk).0" = "platforms/android-$($versions.compileSdk).0"
  "build-tools\$($versions.buildTools)" = "build-tools/$($versions.buildTools)"
  "ndk\$($versions.ndkVersion)" = "ndk/$($versions.ndkVersion)"
  'platform-tools' = 'platform-tools'
}
$missing = @($packages.Keys | Where-Object { -not (Test-Path (Join-Path $env:ANDROID_HOME $_)) } | ForEach-Object { $packages[$_] })
if ($missing.Count -gt 0) {
  Write-Host "Installing Android SDK packages: $($missing -join ', ')"
  & $androidCli --no-metrics "--sdk=$env:ANDROID_HOME" sdk install @missing
  if ($LASTEXITCODE -ne 0) { throw 'Installing Android SDK packages failed' }
}

# ---- Signing key (kept outside the repo) ----
if (-not (Test-Path $SigningProperties)) { throw "Signing properties not found: $SigningProperties" }
$signing = @{}
Get-Content $SigningProperties | Where-Object { $_ -match '^\s*([^#=]+)=(.*)$' } | ForEach-Object {
  $signing[$Matches[1].Trim()] = $Matches[2].Trim()
}
foreach ($k in 'storeFile', 'storePassword', 'keyAlias', 'keyPassword') {
  if (-not $signing[$k]) { throw "Missing $k in $SigningProperties" }
}
# Gradle reads ORG_GRADLE_PROJECT_* variables as project properties (see plugins/withReleaseSigning.js).
$env:ORG_GRADLE_PROJECT_GYMRECORD_STORE_FILE = $signing.storeFile
$env:ORG_GRADLE_PROJECT_GYMRECORD_STORE_PASSWORD = $signing.storePassword
$env:ORG_GRADLE_PROJECT_GYMRECORD_KEY_ALIAS = $signing.keyAlias
$env:ORG_GRADLE_PROJECT_GYMRECORD_KEY_PASSWORD = $signing.keyPassword
$env:ORG_GRADLE_PROJECT_reactNativeArchitectures = $Architectures

# ---- Native project ----
# Prebuild rewrites the package.json scripts for native runs; keep the Expo Go ones.
$packageJson = Get-Content package.json -Raw
try {
  $env:CI = '1'
  npx.cmd expo prebuild --platform android --clean --no-install
  if ($LASTEXITCODE -ne 0) { throw 'expo prebuild failed' }
} finally {
  [IO.File]::WriteAllText((Join-Path $app 'package.json'), $packageJson, (New-Object System.Text.UTF8Encoding($false)))
}

# ---- Build ----
# short-native-paths.gradle keeps the C++ build paths under Windows' 260-character limit and caps
# parallel compilers; with --max-workers=2 the build fits in 16 GB of memory.
$initScript = Join-Path $PSScriptRoot 'short-native-paths.gradle'
Push-Location android
try {
  .\gradlew.bat assembleRelease --no-daemon --max-workers=2 --init-script $initScript
  if ($LASTEXITCODE -ne 0) { throw 'Gradle assembleRelease failed' }
} finally { Pop-Location }

$version = (Get-Content app.json -Raw | ConvertFrom-Json).expo.version
New-Item -ItemType Directory -Force (Join-Path $source 'dist') | Out-Null
$apk = Join-Path $source "dist\GymRecord-$version.apk"
Copy-Item android\app\build\outputs\apk\release\app-release.apk $apk -Force
Write-Host "APK: $apk ($([math]::Round((Get-Item $apk).Length / 1MB, 1)) MB)"
