$ErrorActionPreference = 'Stop'

$projectRoot = $PSScriptRoot
. (Join-Path $projectRoot 'load-local-env.ps1')

if ([string]::IsNullOrWhiteSpace($env:VITE_GOOGLE_CLIENT_ID)) {
    $googleClientId = Read-Host 'Enter your Google Web client ID once (press Enter to skip Google sign-in)'
    if (-not [string]::IsNullOrWhiteSpace($googleClientId)) {
        $googleClientId = $googleClientId.Trim()
        if ($googleClientId -notmatch '\.apps\.googleusercontent\.com$') {
            throw 'That does not look like a Google Web client ID. It should end with .apps.googleusercontent.com.'
        }

        $localEnvPath = Join-Path $projectRoot 'frontend\.env.local'
        $utf8WithoutBom = New-Object System.Text.UTF8Encoding($false)
        [System.IO.File]::WriteAllText(
            $localEnvPath,
            "VITE_GOOGLE_CLIENT_ID=$googleClientId$([Environment]::NewLine)",
            $utf8WithoutBom)
        $env:VITE_GOOGLE_CLIENT_ID = $googleClientId
        $env:GOOGLE_CLIENT_ID = $googleClientId
        Write-Host 'Google client ID saved locally in frontend\.env.local.'
    }
}

$frontendPort = 5173
$backendPort = 8080
$frontendPortInUse = Test-NetConnection -ComputerName localhost -Port $frontendPort -InformationLevel Quiet -WarningAction SilentlyContinue
$backendPortInUse = Test-NetConnection -ComputerName localhost -Port $backendPort -InformationLevel Quiet -WarningAction SilentlyContinue

if ($frontendPortInUse -and $backendPortInUse) {
    $frontendIsLifeOS = $false
    $backendIsLifeOS = $false
    $backendResponse = $null

    try {
        $frontendResponse = Invoke-WebRequest -Uri "http://localhost:$frontendPort/" -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop
        $frontendIsLifeOS = $frontendResponse.StatusCode -eq 200 -and $frontendResponse.Content -match '(?i)<title>\s*LifeOS'
    }
    catch {
        $frontendIsLifeOS = $false
    }

    try {
        $backendResponse = Invoke-RestMethod -Uri "http://localhost:$backendPort/api/health" -TimeoutSec 5 -ErrorAction Stop
        $backendIsLifeOS = $backendResponse.status -eq 'UP' -and
            $backendResponse.service -eq 'LifeOS Backend' -and
            $backendResponse.database -eq 'CONNECTED' -and
            $backendResponse.assistant -eq 'enabled'
    }
    catch {
        $backendIsLifeOS = $false
    }

    if ($frontendIsLifeOS -and $backendResponse -and
            $backendResponse.status -eq 'UP' -and
            $backendResponse.service -eq 'LifeOS Backend' -and
            $backendResponse.database -eq 'CONNECTED' -and
            $backendResponse.assistant -ne 'enabled') {
        throw 'The existing LifeOS backend is an older build without the AI Assistant endpoint. Stop the old frontend/backend terminal with Ctrl+C, then run npm run dev again.'
    }

    if ($frontendIsLifeOS -and $backendIsLifeOS) {
        $frontendHasGoogleClientId = $false
        if (-not [string]::IsNullOrWhiteSpace($env:VITE_GOOGLE_CLIENT_ID)) {
            try {
                $loginModule = Invoke-WebRequest `
                    -Uri "http://localhost:$frontendPort/src/pages/LoginPage.jsx" `
                    -TimeoutSec 5 `
                    -UseBasicParsing `
                    -ErrorAction Stop
                $frontendHasGoogleClientId = $loginModule.Content.Contains($env:VITE_GOOGLE_CLIENT_ID)
            }
            catch {
                $frontendHasGoogleClientId = $false
            }
        }

        if (-not [string]::IsNullOrWhiteSpace($env:VITE_GOOGLE_CLIENT_ID) -and -not $frontendHasGoogleClientId) {
            Write-Host 'The existing LifeOS servers started before Google sign-in was configured.'
            Write-Host 'Stop the old frontend and backend terminals with Ctrl+C, then run npm run dev again to load the saved client ID.'
            return
        }

        Write-Host 'LifeOS is already running and healthy; reusing the existing services.'
        Write-Host 'Open LifeOS at http://localhost:5173'
        Write-Host 'Backend health: http://localhost:8080/api/health'
        if ([string]::IsNullOrWhiteSpace($env:VITE_GOOGLE_CLIENT_ID)) {
            Write-Host 'Google sign-in is disabled. Run npm run dev and enter your Google Web client ID when prompted to enable it.'
        }
        return
    }

    $unverifiedServices = @()
    if (-not $frontendIsLifeOS) {
        $unverifiedServices += "frontend port $frontendPort"
    }
    if (-not $backendIsLifeOS) {
        $unverifiedServices += "backend port $backendPort"
    }
    throw "Port(s) already in use but could not be verified as a healthy LifeOS instance: $($unverifiedServices -join ', '). Stop the conflicting or old server(s), then run npm run dev again."
}

if ($frontendPortInUse) {
    throw "Frontend port $frontendPort is already in use, but backend port $backendPort is free. Stop the old frontend and run npm run dev again."
}
if ($backendPortInUse) {
    throw "Backend port $backendPort is already in use, but frontend port $frontendPort is free. Stop the old backend and run npm run dev again."
}

$ollamaPort = 11434
$ollamaReady = Test-NetConnection -ComputerName localhost -Port $ollamaPort -InformationLevel Quiet -WarningAction SilentlyContinue
if (-not $ollamaReady) {
    $ollamaExe = Join-Path $env:LOCALAPPDATA 'Programs\Ollama\ollama.exe'
    if (Test-Path -LiteralPath $ollamaExe) {
        Write-Host 'Starting the local Ollama service...'
        Start-Process -FilePath $ollamaExe -ArgumentList 'serve' -WindowStyle Hidden
        for ($attempt = 0; $attempt -lt 30; $attempt++) {
            Start-Sleep -Seconds 1
            $ollamaReady = Test-NetConnection -ComputerName localhost -Port $ollamaPort -InformationLevel Quiet -WarningAction SilentlyContinue
            if ($ollamaReady) {
                break
            }
        }
    }

    if (-not $ollamaReady) {
        Write-Warning 'Ollama is not available. LifeOS will start, but the AI Assistant needs Ollama running on localhost:11434.'
    }
}

if ($ollamaReady) {
    $warmModel = if ([string]::IsNullOrWhiteSpace($env:OLLAMA_MODEL)) { 'llama3.2:1b' } else { $env:OLLAMA_MODEL }
    Start-Job -Name 'LifeOS-OllamaWarmup' -ArgumentList $warmModel -ScriptBlock {
        param($modelName)
        try {
            $body = @{ model = $modelName; prompt = ''; keep_alive = '30m'; stream = $false } | ConvertTo-Json
            Invoke-RestMethod -Uri 'http://localhost:11434/api/generate' -Method Post -ContentType 'application/json' -Body $body -TimeoutSec 60 | Out-Null
        }
        catch {
        }
    } | Out-Null
}

$databasePort = 5432
$databaseReady = Test-NetConnection -ComputerName localhost -Port $databasePort -InformationLevel Quiet -WarningAction SilentlyContinue

if (-not $databaseReady) {
    $postgresService = Get-Service -Name 'postgresql*' -ErrorAction SilentlyContinue |
        Where-Object { $_.Status -eq 'Running' } |
        Select-Object -First 1

    if (-not $postgresService) {
        $postgresService = Get-Service -Name 'postgresql*' -ErrorAction SilentlyContinue |
            Select-Object -First 1
        if (-not $postgresService) {
            throw 'PostgreSQL was not found. Install/start PostgreSQL, or make sure it listens on localhost:5432.'
        }

        Write-Host "Starting PostgreSQL service '$($postgresService.Name)'..."
        try {
            Start-Service -Name $postgresService.Name
        }
        catch {
            throw "Could not start PostgreSQL service '$($postgresService.Name)'. Start it from Windows Services or pgAdmin, then run npm run dev again. $($_.Exception.Message)"
        }

        for ($attempt = 0; $attempt -lt 30; $attempt++) {
            Start-Sleep -Seconds 1
            $databaseReady = Test-NetConnection -ComputerName localhost -Port $databasePort -InformationLevel Quiet -WarningAction SilentlyContinue
            if ($databaseReady) {
                break
            }
        }
    }

    if (-not $databaseReady) {
        throw 'PostgreSQL did not become available on localhost:5432. Check that the database service is running, then try again.'
    }
}

$databasePassword = $env:DB_PASSWORD
if (-not [string]::IsNullOrWhiteSpace($databasePassword)) {
    $securePassword = ConvertTo-SecureString -String $databasePassword -AsPlainText -Force
}
else {
    $credentialPath = Join-Path $env:LOCALAPPDATA 'LifeOS\db-password.dpapi'
    if (Test-Path -LiteralPath $credentialPath) {
        $encryptedPassword = (Get-Content -LiteralPath $credentialPath -Raw).Trim()
        $securePassword = ConvertTo-SecureString -String $encryptedPassword
    }
}

if ($null -eq $securePassword) {
    $securePassword = Read-Host 'Enter the PostgreSQL password for DB_USERNAME (default: postgres)' -AsSecureString
}

if ($null -ne $securePassword -and $securePassword.Length -gt 0) {
    $credentialPath = Join-Path $env:LOCALAPPDATA 'LifeOS\db-password.dpapi'
    $credentialDirectory = Split-Path -Parent $credentialPath
    New-Item -ItemType Directory -Path $credentialDirectory -Force | Out-Null
    ConvertFrom-SecureString -SecureString $securePassword |
        Set-Content -LiteralPath $credentialPath -Encoding ASCII

    $passwordPointer = [IntPtr]::Zero
    try {
        $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
        $databasePassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    }
    finally {
        if ($passwordPointer -ne [IntPtr]::Zero) {
            [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
        }
    }
}

if ([string]::IsNullOrWhiteSpace($databasePassword)) {
    throw 'A PostgreSQL password is required. Enter it at the prompt once; LifeOS will save it encrypted for this Windows account.'
}

$backendJob = $null
$frontendJob = $null

try {
    $googleClientId = $env:GOOGLE_CLIENT_ID
    $viteGoogleClientId = $env:VITE_GOOGLE_CLIENT_ID

    $backendJob = Start-Job -Name 'LifeOS-Backend' -ArgumentList $projectRoot, $databasePassword, $googleClientId, $viteGoogleClientId -ScriptBlock {
        param($root, $password, $googleId, $viteGoogleId)
        Set-Location $root
        $env:DB_PASSWORD = $password
        if (-not [string]::IsNullOrWhiteSpace($googleId)) {
            $env:GOOGLE_CLIENT_ID = $googleId
        }
        if (-not [string]::IsNullOrWhiteSpace($viteGoogleId)) {
            $env:VITE_GOOGLE_CLIENT_ID = $viteGoogleId
        }
        & (Join-Path $root 'backend\run-local.ps1')
    }

    $frontendJob = Start-Job -Name 'LifeOS-Frontend' -ArgumentList $projectRoot, $viteGoogleClientId -ScriptBlock {
        param($root, $viteGoogleId)
        Set-Location $root
        if (-not [string]::IsNullOrWhiteSpace($viteGoogleId)) {
            $env:VITE_GOOGLE_CLIENT_ID = $viteGoogleId
        }
        & npm run dev:frontend
        if ($LASTEXITCODE -ne 0) {
            throw "Frontend exited with code $LASTEXITCODE."
        }
    }

    $databasePassword = $null
    Write-Host 'Starting LifeOS frontend and backend. Keep this terminal open.'
    Write-Host 'Open LifeOS at http://localhost:5173'
    Write-Host 'The frontend proxies /api requests to the backend on localhost:8080.'
    if ([string]::IsNullOrWhiteSpace($viteGoogleClientId)) {
        Write-Host 'Google sign-in is not configured. Add the client ID to frontend\.env.local and restart.'
    }
    Write-Host 'Press Ctrl+C to stop both application services.'

    while ($true) {
        Receive-Job -Job $backendJob -ErrorAction Continue |
            ForEach-Object { Write-Host "[Backend] $_" }
        Receive-Job -Job $frontendJob -ErrorAction Continue |
            ForEach-Object { Write-Host "[Frontend] $_" }

        if ($backendJob.State -in @('Failed', 'Completed', 'Stopped')) {
            throw "The backend stopped with state '$($backendJob.State)'. Review its output above."
        }
        if ($frontendJob.State -in @('Failed', 'Completed', 'Stopped')) {
            throw "The frontend stopped with state '$($frontendJob.State)'. Review its output above."
        }

        Start-Sleep -Milliseconds 500
    }
}
finally {
    $databasePassword = $null
    foreach ($job in @($frontendJob, $backendJob)) {
        if ($null -ne $job) {
            if ($job.State -in @('Running', 'NotStarted')) {
                Stop-Job -Job $job -ErrorAction SilentlyContinue
            }
            Remove-Job -Job $job -Force -ErrorAction SilentlyContinue
        }
    }
}
