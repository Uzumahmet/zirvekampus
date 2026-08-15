@echo off
cls
title ideora - Firebase Deploy Sihirbazi

echo =======================================================
echo          IDEORA SIHIRBAZI (ONLY DEPLOY)
echo =======================================================
echo.
echo Not: "firebase deploy" projeyi kendi icinde zaten yeniden
echo derliyor. Burada tam "npm run build" calistirip vakit
echo kaybetmek yerine, once hizli bir TypeScript tip kontrolu
echo yapip hatalari erkenden yakaliyoruz.
echo.

:type_check
echo =======================================================
echo.
echo [1/2] Hizli Tip Kontrolu Yapiliyor (type-check)...
echo.
call npm run type-check
if %errorlevel% neq 0 goto build_hata
echo.
echo [OK] Tip kontrolu basarili, kod deploy icin hazir!
goto firebase_deploy

:firebase_deploy
echo.
echo =======================================================
echo.
echo [2/2] Firebase Dagitimi Yapiliyor...
echo.
call firebase deploy
if %errorlevel% neq 0 (
    REM firebase CLI yoksa npx ile dene
    call npx firebase deploy
    if %errorlevel% neq 0 goto deploy_hata
)
echo.
echo [BASARILI] ideora basariyla guncellendi ve canliya alindi!
echo.
echo Canli Site: https://ideora-2026.web.app
echo =======================================================
echo.
pause
exit /b 0

:build_hata
echo.
echo [HATA] Tip kontrolunde hata bulundu! Once bu hatalari duzelt,
echo        sonra tekrar dene. Dagitim iptal edildi.
pause
exit /b 1

:deploy_hata
echo.
echo [HATA] Firebase dagitimi basarisiz oldu!
pause
exit /b 1
