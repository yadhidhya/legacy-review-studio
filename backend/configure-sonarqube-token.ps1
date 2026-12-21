$ErrorActionPreference = "Stop"

$envPath = Join-Path $PSScriptRoot ".env"
if (-not (Test-Path -LiteralPath $envPath)) {
    throw "Backend .env file was not found at $envPath"
}

Read-Host "Copy your SonarQube token to the clipboard, then press Enter here (do not paste into this prompt)" | Out-Null
$token = (Get-Clipboard -Raw).Trim()

try {
    if ([string]::IsNullOrWhiteSpace($token)) {
        throw "The clipboard is empty. Copy the generated SonarQube token, then run this script again."
    }
    if ($token.Length -lt 20) {
        throw "The value is too short to be a SonarQube token. Copy the generated token itself and try again."
    }
    if ($token -match '["\r\n]') {
        throw "The token contains a character that cannot be safely written to the environment file."
    }

    $authBytes = [System.Text.Encoding]::UTF8.GetBytes($token + ":")
    $authHeader = [Convert]::ToBase64String($authBytes)
    $validation = Invoke-RestMethod `
        -Uri "http://localhost:9000/api/authentication/validate" `
        -Headers @{ Authorization = "Basic $authHeader" } `
        -TimeoutSec 5
    if (-not $validation.valid) {
        throw "SonarQube rejected this token. Generate a Project Analysis Token for the configured project and try again."
    }

    $lines = [System.IO.File]::ReadAllLines($envPath)
    $tokenLineFound = $false
    for ($i = 0; $i -lt $lines.Length; $i++) {
        if ($lines[$i] -match '^\s*SONARQUBE_TOKEN\s*=') {
            $lines[$i] = 'SONARQUBE_TOKEN="' + $token + '"'
            $tokenLineFound = $true
            break
        }
    }

    if (-not $tokenLineFound) {
        throw "SONARQUBE_TOKEN setting was not found in the backend .env file."
    }

    [System.IO.File]::WriteAllLines($envPath, $lines, (New-Object System.Text.UTF8Encoding($false)))
    Write-Output "SonarQube accepted the token and it was saved to the ignored backend .env file. The token was not displayed."
}
finally {
    $token = $null
}
