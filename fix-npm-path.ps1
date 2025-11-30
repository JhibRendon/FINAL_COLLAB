# Quick fix script to add Node.js to PATH
# Run this if npm is not recognized in a new PowerShell window

Write-Host "Fixing Node.js PATH..." -ForegroundColor Cyan

# Add to current session
$env:PATH += ";C:\Program Files\nodejs"

# Add to user PATH permanently
$currentPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($currentPath -notlike "*nodejs*") {
    [Environment]::SetEnvironmentVariable("Path", $currentPath + ";C:\Program Files\nodejs", "User")
    Write-Host "✓ Added Node.js to PATH permanently" -ForegroundColor Green
} else {
    Write-Host "✓ Node.js already in PATH" -ForegroundColor Green
}

# Verify
Write-Host ""
Write-Host "Verifying installation..." -ForegroundColor Cyan
try {
    $nodeVersion = node --version
    $npmVersion = npm --version
    Write-Host "✓ Node.js: $nodeVersion" -ForegroundColor Green
    Write-Host "✓ npm: $npmVersion" -ForegroundColor Green
    Write-Host ""
    Write-Host "SUCCESS! npm should now work in this window." -ForegroundColor Green
    Write-Host ""
    Write-Host "Note: For NEW PowerShell windows, you may need to:" -ForegroundColor Yellow
    Write-Host "  1. Restart your computer, OR" -ForegroundColor Yellow
    Write-Host "  2. Close and reopen PowerShell" -ForegroundColor Yellow
} catch {
    Write-Host "✗ Error: $_" -ForegroundColor Red
    Write-Host ""
    Write-Host "Make sure Node.js is installed at: C:\Program Files\nodejs\" -ForegroundColor Yellow
}

