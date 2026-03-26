# PowerShell script to update .env file with localhost API URL
$envFile = ".env"
$apiUrl = "http://localhost:5000/api"

if (Test-Path $envFile) {
    $content = Get-Content $envFile
    $updated = $false
    
    $newContent = $content | ForEach-Object {
        if ($_ -match "^VITE_API_BASE_URL=") {
            $updated = $true
            "VITE_API_BASE_URL=$apiUrl"
        } else {
            $_
        }
    }
    
    if (-not $updated) {
        $newContent += "VITE_API_BASE_URL=$apiUrl"
    }
    
    $newContent | Set-Content $envFile
    Write-Host "✅ Updated .env file with: VITE_API_BASE_URL=$apiUrl" -ForegroundColor Green
} else {
    "VITE_API_BASE_URL=$apiUrl" | Out-File -FilePath $envFile -Encoding utf8
    Write-Host "✅ Created .env file with: VITE_API_BASE_URL=$apiUrl" -ForegroundColor Green
}

Write-Host "`n⚠️  IMPORTANT: Restart your frontend dev server for changes to take effect!" -ForegroundColor Yellow
Write-Host "   Run: npm run dev" -ForegroundColor Cyan

