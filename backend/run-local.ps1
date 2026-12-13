$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
. (Join-Path $projectRoot 'load-local-env.ps1')

$maven = Get-Command mvn -ErrorAction SilentlyContinue
if (-not $maven) {
    throw 'Maven is not installed or is not available on PATH.'
}

$previousLocation = Get-Location
$previousDbPassword = [Environment]::GetEnvironmentVariable('DB_PASSWORD', 'Process')
$previousJwtSecret = [Environment]::GetEnvironmentVariable('JWT_SECRET', 'Process')

try {
    if ([string]::IsNullOrWhiteSpace($env:DB_PASSWORD)) {
        $securePassword = Read-Host 'Enter the PostgreSQL password for DB_USERNAME (default: postgres)' -AsSecureString
        $passwordPointer = [IntPtr]::Zero
        try {
            $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
            $env:DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
        }
        finally {
            if ($passwordPointer -ne [IntPtr]::Zero) {
                [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
            }
        }
    }

    if ([string]::IsNullOrWhiteSpace($env:JWT_SECRET)) {
        $secretBytes = New-Object byte[] 32
        $random = [Security.Cryptography.RandomNumberGenerator]::Create()
        try {
            $random.GetBytes($secretBytes)
            $env:JWT_SECRET = [Convert]::ToBase64String($secretBytes)
        }
        finally {
            $random.Dispose()
        }
    }

    Set-Location $PSScriptRoot
    & $maven.Source spring-boot:run
    if ($LASTEXITCODE -ne 0) {
        throw "LifeOS backend exited with code $LASTEXITCODE."
    }
}
finally {
    Set-Location $previousLocation

    if ($null -eq $previousDbPassword) {
        Remove-Item Env:DB_PASSWORD -ErrorAction SilentlyContinue
    }
    else {
        $env:DB_PASSWORD = $previousDbPassword
    }

    if ($null -eq $previousJwtSecret) {
        Remove-Item Env:JWT_SECRET -ErrorAction SilentlyContinue
    }
    else {
        $env:JWT_SECRET = $previousJwtSecret
    }
}
