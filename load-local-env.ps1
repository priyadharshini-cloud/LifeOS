$localEnvPath = Join-Path $PSScriptRoot 'frontend\.env.local'
$localGoogleClientId = $null

if (Test-Path -LiteralPath $localEnvPath) {
    foreach ($line in Get-Content -LiteralPath $localEnvPath) {
        if ($line -match '^\s*VITE_GOOGLE_CLIENT_ID\s*=\s*(.*?)\s*$') {
            $localGoogleClientId = $Matches[1].Trim()
        }
    }
}

if ($localGoogleClientId -and $localGoogleClientId.Length -ge 2) {
    if (($localGoogleClientId.StartsWith('"') -and $localGoogleClientId.EndsWith('"')) -or
        ($localGoogleClientId.StartsWith("'") -and $localGoogleClientId.EndsWith("'"))) {
        $localGoogleClientId = $localGoogleClientId.Substring(1, $localGoogleClientId.Length - 2)
    }
}

if ($localGoogleClientId -match '^replace-with-your-google-web-client-id') {
    $localGoogleClientId = $null
}

if (-not [string]::IsNullOrWhiteSpace($localGoogleClientId)) {
    $env:VITE_GOOGLE_CLIENT_ID = $localGoogleClientId
    $env:GOOGLE_CLIENT_ID = $localGoogleClientId
}
elseif (-not [string]::IsNullOrWhiteSpace($env:VITE_GOOGLE_CLIENT_ID) -and
        [string]::IsNullOrWhiteSpace($env:GOOGLE_CLIENT_ID)) {
    $env:GOOGLE_CLIENT_ID = $env:VITE_GOOGLE_CLIENT_ID
}
elseif (-not [string]::IsNullOrWhiteSpace($env:GOOGLE_CLIENT_ID) -and
        [string]::IsNullOrWhiteSpace($env:VITE_GOOGLE_CLIENT_ID)) {
    $env:VITE_GOOGLE_CLIENT_ID = $env:GOOGLE_CLIENT_ID
}
elseif (-not [string]::IsNullOrWhiteSpace($env:GOOGLE_CLIENT_ID) -and
        $env:GOOGLE_CLIENT_ID -ne $env:VITE_GOOGLE_CLIENT_ID) {
    throw 'Google client IDs differ between the frontend and backend. Put one shared ID in frontend\.env.local.'
}
