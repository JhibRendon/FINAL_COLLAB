# PowerShell script to download and install Node.js LTS
Write-Host "Node.js Installation Script" -ForegroundColor Green
Write-Host "===========================" -ForegroundColor Green
Write-Host ""

# Check if running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Host "WARNING: Not running as Administrator. Installation may require elevation." -ForegroundColor Yellow
    Write-Host ""
}

# Node.js LTS download URL (Windows x64 installer)
$nodeVersion = "20.18.0"  # Latest LTS version - update if needed
$downloadUrl = "https://nodejs.org/dist/v$nodeVersion/node-v$nodeVersion-x64.msi"
$installerPath = "$env:TEMP\nodejs-installer.msi"

Write-Host "Downloading Node.js v$nodeVersion..." -ForegroundColor Cyan
Write-Host "URL: $downloadUrl" -ForegroundColor Gray
Write-Host ""

try {
    # Download the installer
    Invoke-WebRequest -Uri $downloadUrl -OutFile $installerPath -UseBasicParsing
    Write-Host "Download complete!" -ForegroundColor Green
    Write-Host ""
    
    Write-Host "Starting Node.js installer..." -ForegroundColor Cyan
    Write-Host "Please follow the installation wizard:" -ForegroundColor Yellow
    Write-Host "  1. Click 'Next' through the wizard" -ForegroundColor Yellow
    Write-Host "  2. Accept the license agreement" -ForegroundColor Yellow
    Write-Host "  3. IMPORTANT: Make sure 'Add to PATH' is checked!" -ForegroundColor Yellow
    Write-Host "  4. Click 'Install' and wait for completion" -ForegroundColor Yellow
    Write-Host ""
    
    # Run the installer
    Start-Process -FilePath "msiexec.exe" -ArgumentList "/i `"$installerPath`" /quiet /norestart" -Wait
    
    Write-Host ""
    Write-Host "Installation complete!" -ForegroundColor Green
    Write-Host ""
    Write-Host "IMPORTANT: Please close and reopen PowerShell for changes to take effect." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "After reopening PowerShell, verify installation with:" -ForegroundColor Cyan
    Write-Host "  node --version" -ForegroundColor White
    Write-Host "  npm --version" -ForegroundColor White
    Write-Host ""
    
    # Clean up
    Remove-Item $installerPath -ErrorAction SilentlyContinue
    
} catch {
    Write-Host "Error occurred: $_" -ForegroundColor Red
    Write-Host ""
    Write-Host "Manual installation steps:" -ForegroundColor Yellow
    Write-Host "1. Visit https://nodejs.org/" -ForegroundColor White
    Write-Host "2. Download the LTS version for Windows" -ForegroundColor White
    Write-Host "3. Run the installer and make sure 'Add to PATH' is checked" -ForegroundColor White
    Write-Host "4. Close and reopen PowerShell" -ForegroundColor White
    exit 1
}

