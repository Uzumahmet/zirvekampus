@echo off
chcp 65001 >nul
title Proje Zip Olusturucu

echo ====================================================
echo   Proje Kaynak Kodlari Paketleniyor...
echo ====================================================

powershell -NoProfile -ExecutionPolicy Bypass -Command "$excludeNames = @('node_modules', '.git', '.md','.next', '.firebase', 'build', 'dist', 'out', 'temp', 'tmp', '.env.local', '.env.production.local', '.env.development.local'); $excludeExts = @('.zip', '.rar', '.7z', '.log', '.tsbuildinfo'); $outputZip = 'ideora.zip'; Write-Host '[1/2] Dosyalar taraniyor...' -ForegroundColor Cyan; $items = Get-ChildItem -Path . | Where-Object { $excludeNames -notcontains $_.Name -and $excludeExts -notcontains $_.Extension -and $_.Name -ne $outputZip }; Write-Host ('[2/2] Arsiv olusturuluyor ({0})...' -f $outputZip) -ForegroundColor Cyan; Compress-Archive -Path $items -DestinationPath $outputZip -Force; if (Test-Path $outputZip) { $size = [math]::Round((Get-Item $outputZip).Length / 1MB, 2); Write-Host ''; Write-Host ('[BASARILI] Arsiv olusturuldu: {0} ({1} MB)' -f $outputZip, $size) -ForegroundColor Green } else { Write-Host ''; Write-Host '[HATA] Zip olusturulamadi!' -ForegroundColor Red }"

echo ====================================================
echo Islem tamamlandi. Kapatmak icin bir tusa basin...
pause >nul
