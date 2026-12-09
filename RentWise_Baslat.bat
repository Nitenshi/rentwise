@echo off
chcp 65001 >nul
cd /d "%~dp0"
title RentWise Sunucu

where node >nul 2>nul
if errorlevel 1 (
    echo [HATA] Node.js bulunamadi. Lutfen Node.js kurup tekrar deneyin.
    pause
    exit /b 1
)

echo RentWise baslatiliyor...
echo Tarayici aciliyor: http://localhost:3000
echo Kapatmak icin bu pencereyi kapatabilir veya Ctrl+C tusuna basabilirsiniz.
echo.

start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"
node src/server.js

echo.
echo Sunucu durdu.
pause
