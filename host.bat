@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul
cls
title ideora - Host Sihirbazi

:: Bilgisayarin yerel IP adresini bulma
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| find "IPv4"') do (
    set ip=%%a
    set ip=!ip: =!
    set LOCAL_IP=!ip!
)
if "%LOCAL_IP%"=="" set LOCAL_IP=IP_Bulunamadi

:: Sunucunun hem Local (localhost) hem de Network (IP) uzerinde calismasi icin 0.0.0.0 bagliyoruz
set BIND_IP=0.0.0.0

:menu
cls
echo =======================================================
echo    IDEORA HOST SIHIRBAZI (Yerel IP: %LOCAL_IP%)
echo =======================================================
echo.
echo   [1] Gelistirme Sunucusu (npm run dev)
echo   [2] Production Sunucusu (build + start)
echo   [3] Sadece Production Baslat (mevcut build ile)
echo   [4] Bagimliliklari Yukle (npm install)
echo   [5] Sunucuyu Durdur (Portu temizle)
echo   [6] Cikis
echo.
echo =======================================================
set /p secim="Seciminizi yapin (1-6): "

if "%secim%"=="1" goto dev_server
if "%secim%"=="2" goto prod_build_start
if "%secim%"=="3" goto prod_start_only
if "%secim%"=="4" goto npm_install
if "%secim%"=="5" goto kill_port
if "%secim%"=="6" goto cikis

echo.
echo [HATA] Gecersiz secim! Lutfen 1-6 arasi bir deger girin.
pause
goto menu

:get_port
echo.
set "PORT=3000"
set /p PORT="Host edilecek port numarasini girin [Varsayilan: 3000]: "
if "%PORT%"=="" set "PORT=3000"
exit /b 0

:kill_port
cls
echo =======================================================
echo    PORT TEMIZLENIYOR
echo =======================================================
call :get_port
call :do_kill_port
echo.
pause
goto menu

:do_kill_port
echo.
echo %PORT% portunu kullanan islemler kontrol ediliyor...
set "found=0"
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:"[:.]%PORT% .*LISTENING"') do (
    set "found=1"
    echo    -^> PID %%p sonlandiriliyor...
    taskkill /PID %%p /F >nul 2>&1
)
if "!found!"=="0" (
    echo    %PORT% portunda calisan bir islem bulunamadi.
) else (
    echo    [OK] %PORT% portu temizlendi.
)
exit /b 0

:dev_server
cls
echo =======================================================
echo    GELISTIRME SUNUCUSU BASLATILIYOR (npm run dev)
echo =======================================================
call :get_port
call :do_kill_port
set "START_CMD=npm run dev -- -H %BIND_IP% -p %PORT%"
set "WINDOW_TITLE=ideora Dev Sunucusu (%PORT%)"
goto start_server

:prod_build_start
cls
echo =======================================================
echo    [1/2] Next.js Projesi Derleniyor (npm run build)
echo =======================================================
echo.
call npm run build
if %errorlevel% neq 0 goto build_hata
echo.
echo [OK] Build islemi basariyla tamamlandi!
echo.
call :get_port
call :do_kill_port
set "START_CMD=npm run start -- -H %BIND_IP% -p %PORT%"
set "WINDOW_TITLE=ideora Prod Sunucusu (%PORT%)"
goto start_server

:prod_start_only
cls
echo =======================================================
echo    PRODUCTION SUNUCUSU BASLATILIYOR (npm run start)
echo =======================================================
echo.
if not exist ".next\BUILD_ID" (
    echo [UYARI] ".next" klasorunde gecerli bir Production Build (BUILD_ID) bulunamadi!
    echo.
    echo Bu durum genelde sunucunun daha once sadece Gelistirme (dev) modunda
    echo calistirilmasindan kaynaklanir. Production modunda baslatabilmek icin
    echo projenin derlenmesi (build alinmasi) gerekmektedir.
    echo.
    set "otomatik_build=E"
    set /p otomatik_build="Simdi otomatik Build alip sunucu baslatilsin mi? (E/H) [Varsayilan: E]: "
    if /i "!otomatik_build!"=="H" goto menu
    goto prod_build_start
)
call :get_port
call :do_kill_port
set "START_CMD=npm run start -- -H %BIND_IP% -p %PORT%"
set "WINDOW_TITLE=ideora Prod Sunucusu (%PORT%)"
goto start_server

:start_server
echo.
echo Sunucu ayri bir pencerede baslatilacak...
start "%WINDOW_TITLE%" cmd /k %START_CMD%
call :wait_for_port
if "!port_ready!"=="1" (
    start "" "http://localhost:%PORT%"
    cls
    echo =======================================================
    echo    SUNUCU AKTIF
    echo =======================================================
    echo.
    echo   - Local:   http://localhost:%PORT%
    echo   - Network: http://%LOCAL_IP%:%PORT%
    echo.
    echo [OK] Tarayici acildi. Sunucuyu durdurmak icin acilan
    echo      ayri pencereyi kapatin veya bu menuden [5] kullanin.
) else (
    echo.
    echo [UYARI] Sunucu 30 saniye icinde %PORT% portunu acmadi.
    echo         Lutfen acilan siyah ekrani kontrol edin.
)
pause
goto menu

:wait_for_port
set "port_ready=0"
echo Sunucunun ayaga kalkmasi bekleniyor...
for /l %%i in (1,1,30) do (
    netstat -ano | findstr /r /c:"[:.]%PORT% .*LISTENING" >nul 2>&1
    if not errorlevel 1 (
        set "port_ready=1"
        goto :wait_done
    )
    timeout /t 1 /nobreak >nul
)
:wait_done
exit /b 0

:npm_install
cls
echo =======================================================
echo    BAGIMLILIKLAR YUKLENIYOR (npm install)
echo =======================================================
echo.
call npm install
if %errorlevel% neq 0 (
    echo.
    echo [HATA] npm install basarisiz oldu!
    pause
    goto menu
)
echo.
echo [OK] Bagimliliklar basariyla yuklendi!
pause
goto menu

:build_hata
echo.
echo [HATA] Next.js build islemi basarisiz oldu!
pause
goto menu

:cikis
echo.
echo Cikis yapiliyor...
exit /b 0