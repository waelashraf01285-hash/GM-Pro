@echo off
title GM Pro Server
color 0A

:: Add URL reservation (needed to listen on all interfaces)
netsh http add urlacl url=http://+:3000/ user=Everyone >nul 2>&1

:: Open firewall port
netsh advfirewall firewall add rule name="GM Pro Server" dir=in action=allow protocol=TCP localport=3000 >nul 2>&1

echo.
echo  ======================================
echo    GM Pro Server - Starting...
echo  ======================================
echo.

powershell -ExecutionPolicy Bypass -File "%~dp0start-server.ps1"

pause
