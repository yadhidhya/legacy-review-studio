param(
    [string]$ToolsDirectory = (Join-Path $env:LOCALAPPDATA 'LegacyReviewStudio/AndroidBuildTools'),
    [string]$SigningDirectory = (Join-Path $env:LOCALAPPDATA 'LegacyReviewStudio/AndroidSigning')
)

$ErrorActionPreference = 'Stop'
$androidRoot = $PSScriptRoot
$projectRoot = Split-Path -Parent $androidRoot
$sdk = Join-Path $ToolsDirectory 'sdk'
$gradle = Join-Path $ToolsDirectory 'gradle-8.13/bin/gradle.bat'
$apkSigner = Join-Path $sdk 'build-tools/36.0.0/apksigner.bat'
$aapt = Join-Path $sdk 'build-tools/36.0.0/aapt2.exe'
$androidAlias = 'legacy-review-studio'
$package = 'app.legacyreviewstudio.android'
$apkName = 'Legacy-Review-Studio.apk'
$downloads = Join-Path $projectRoot 'public/downloads'
$assetLinksPath = Join-Path $projectRoot 'public/.well-known/assetlinks.json'
$keyStore = Join-Path $SigningDirectory 'release.p12'
$passwordFile = Join-Path $SigningDirectory 'password.dpapi'

foreach ($tool in @($gradle, $apkSigner, $aapt)) {
    if (!(Test-Path -LiteralPath $tool -PathType Leaf)) { throw "Missing Android build tool: $tool" }
}
if (!$env:JAVA_HOME) {
    $env:JAVA_HOME = Split-Path -Parent (Split-Path -Parent (Get-Command java.exe).Source)
}
$env:ANDROID_HOME = $sdk
$env:GRADLE_USER_HOME = Join-Path $ToolsDirectory 'gradle-cache'
$keyTool = Join-Path $env:JAVA_HOME 'bin/keytool.exe'

& $gradle -p $androidRoot --no-daemon ':app:assembleRelease'
if ($LASTEXITCODE -ne 0) { throw 'Android build failed.' }

$hasKey = Test-Path -LiteralPath $keyStore -PathType Leaf
$hasPassword = Test-Path -LiteralPath $passwordFile -PathType Leaf
if ($hasKey -ne $hasPassword -or (!$hasKey -and (Test-Path -LiteralPath $assetLinksPath))) {
    throw 'Restore the original signing files before signing another release.'
}

New-Item -ItemType Directory -Path $SigningDirectory -Force | Out-Null
try {
    if ($hasKey) {
        $protectedPassword = (Get-Content -LiteralPath $passwordFile -Raw).Trim() | ConvertTo-SecureString
        $env:LRS_APK_SIGNING_PASSWORD = [Net.NetworkCredential]::new('', $protectedPassword).Password
    } else {
        $env:LRS_APK_SIGNING_PASSWORD = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
        $keyArgs = @('-genkeypair', '-keystore', $keyStore, '-storetype', 'PKCS12', '-alias', $androidAlias,
            '-storepass:env', 'LRS_APK_SIGNING_PASSWORD', '-keypass:env', 'LRS_APK_SIGNING_PASSWORD',
            '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000', '-dname', 'CN=Legacy Review Studio Android')
        & $keyTool @keyArgs
        if ($LASTEXITCODE -ne 0) { throw 'Android signing key generation failed.' }
        $protectedPassword = ConvertTo-SecureString $env:LRS_APK_SIGNING_PASSWORD -AsPlainText -Force
        $protectedPassword | ConvertFrom-SecureString | Set-Content -LiteralPath $passwordFile -NoNewline
    }

    $release = Join-Path $androidRoot 'app/build/outputs/apk/release'
    $signed = Join-Path $release $apkName
    $signArgs = @('sign', '--ks', $keyStore, '--ks-key-alias', $androidAlias, '--ks-pass', 'env:LRS_APK_SIGNING_PASSWORD',
        '--key-pass', 'env:LRS_APK_SIGNING_PASSWORD', '--v4-signing-enabled', 'false', '--out', $signed,
        (Join-Path $release 'app-release-unsigned.apk'))
    & $apkSigner @signArgs
    if ($LASTEXITCODE -ne 0) { throw 'Android APK signing failed.' }
} finally {
    Remove-Item -Path 'Env:LRS_APK_SIGNING_PASSWORD' -ErrorAction SilentlyContinue
}

$verification = & $apkSigner verify --verbose --print-certs $signed
if ($LASTEXITCODE -ne 0) { throw 'Signed APK verification failed.' }
$certLine = $verification | Select-String '^Signer #1 certificate SHA-256 digest: ([a-f0-9]{64})$'
if ($certLine.Matches.Count -ne 1) { throw 'Could not identify the Android signing certificate.' }
$hex = $certLine.Matches[0].Groups[1].Value.ToUpperInvariant()
$fingerprint = ([regex]::Matches($hex, '..') | ForEach-Object Value) -join ':'
$badging = & $aapt dump badging $signed
if ($LASTEXITCODE -ne 0 -or !($badging -match "^package: name='$([regex]::Escape($package))'") -or
    !($badging -match "^launchable-activity:")) {
    throw 'The signed APK package or launcher was not valid.'
}

if (Test-Path -LiteralPath $assetLinksPath -PathType Leaf) {
    $current = Get-Content -LiteralPath $assetLinksPath -Raw | ConvertFrom-Json
    if ($current.target.package_name -ne $package -or $current.target.sha256_cert_fingerprints -notcontains $fingerprint) {
        throw 'The APK signing identity differs from the published website association.'
    }
}
$statement = @(
    @{
        relation = @('delegate_permission/common.handle_all_urls')
        target = @{
            namespace = 'android_app'
            package_name = $package
            sha256_cert_fingerprints = @($fingerprint)
        }
    }
)
New-Item -ItemType Directory -Path $downloads,(Split-Path -Parent $assetLinksPath) -Force | Out-Null
ConvertTo-Json -InputObject $statement -Depth 6 | Set-Content -LiteralPath $assetLinksPath -Encoding utf8NoBOM
Copy-Item -LiteralPath $signed -Destination (Join-Path $downloads $apkName) -Force
$badging | Select-String '^package:|^sdkVersion:|^targetSdkVersion:|^launchable-activity:'
$verification | Select-String '^Verifies|^Verified using v[123] scheme|^Signer #1 certificate SHA-256 digest:'
