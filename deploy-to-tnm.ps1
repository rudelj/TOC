[CmdletBinding()]
param(
    [string]$Server = "tnm.etsi.org",
    [int]$Port = 29419,
    [string]$User = "admjjr",
    [string]$Password = ""
)

Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host "  Deploiement de ETSI TOC vers https://$Server/TOC/" -ForegroundColor Cyan
Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host ""

if ([string]::IsNullOrWhiteSpace($Password)) {
    $secPass = Read-Host "Mot de passe pour $User@$Server" -AsSecureString
    $BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secPass)
    $Password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)
}

Write-Host "`n==> Execution du script de deploiement distant sur $Server (Port $Port)..." -ForegroundColor Yellow

$remoteCommand = "curl -sSL https://raw.githubusercontent.com/rudelj/TOC/main/deploy-in-putty.sh | sudo bash"

& plink -P $Port -l $User -pw $Password -batch $Server $remoteCommand

Write-Host "`n==> Verification HTTP de https://$Server/TOC/ ..." -ForegroundColor Cyan
try {
    $res = curl.exe -I -k "https://$Server/TOC/"
    Write-Host "`nReponse du serveur :" -ForegroundColor Green
    Write-Host $res
    Write-Host "`nL'application est disponible sur : https://$Server/TOC/" -ForegroundColor Green
} catch {
    Write-Host "`nVerification HTTP terminee. Rendez-vous sur : https://$Server/TOC/" -ForegroundColor Yellow
}
