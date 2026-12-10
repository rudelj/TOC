[CmdletBinding()]
param(
    [string]$Server = "tnm.etsi.org",
    [int]$Port = 29419,
    [string]$User = "rudel",
    [string]$Password = ""
)

$ErrorActionPreference = "Stop"

Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host "  Deploiement de ETSI TOC vers https://$Server/TOC/" -ForegroundColor Cyan
Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host ""

if ([string]::IsNullOrWhiteSpace($Password)) {
    $secPass = Read-Host "Mot de passe pour $User@$Server" -AsSecureString
    $BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secPass)
    $Password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)
}

Write-Host "`n==> [1/4] Build local et empaquetage de dist/ + backend/ ..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) { throw "Build frontend echoue." }

$tarPath = Join-Path $env:TEMP "toc_deploy.tar.gz"
if (Test-Path $tarPath) { Remove-Item $tarPath -Force }
tar.exe -czf $tarPath --exclude="backend/__pycache__" dist backend deploy-in-putty.sh
if ($LASTEXITCODE -ne 0) { throw "Creation de l'archive tar.gz echouee." }

Write-Host "`n==> [2/4] Transfert PuTTY (pscp) vers $Server`:$Port ..." -ForegroundColor Yellow
& pscp -P $Port -l $User -pw $Password -batch $tarPath "${User}@${Server}:/tmp/toc_deploy.tar.gz"
if ($LASTEXITCODE -ne 0) { throw "Transfert pscp echoue." }

Write-Host "`n==> [3/4] Deploiement distant via plink sur $Server ..." -ForegroundColor Yellow
$escapedPass = $Password -replace "'", "'`"'`"'"
$remoteCommand = "rm -rf /tmp/toc_deploy && mkdir -p /tmp/toc_deploy && tar -xzf /tmp/toc_deploy.tar.gz -C /tmp/toc_deploy && sed -i 's/\r$//' /tmp/toc_deploy/deploy-in-putty.sh && printf '%s\n' '$escapedPass' | sudo -S bash /tmp/toc_deploy/deploy-in-putty.sh && rm -f /tmp/toc_deploy.tar.gz"
& plink -P $Port -l $User -pw $Password -batch $Server $remoteCommand

Remove-Item $tarPath -Force -ErrorAction SilentlyContinue

Write-Host "`n==> [4/4] Verification HTTP de https://$Server/TOC/ ..." -ForegroundColor Cyan
try {
    $res = curl.exe -s -k "https://$Server/TOC/api/health"
    Write-Host "`nReponse API Health :" -ForegroundColor Green
    Write-Host $res
    Write-Host "`nL'application est disponible sur : https://$Server/TOC/" -ForegroundColor Green
} catch {
    Write-Host "`nVerification HTTP terminee. Rendez-vous sur : https://$Server/TOC/" -ForegroundColor Yellow
}
