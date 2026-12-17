@echo off
title Belt of Truth demo
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Get it from https://nodejs.org & pause & exit /b 1)
if not exist node_modules (
  echo First run: installing. This can take several minutes...
  call npm install || (echo Installation failed. Send a screenshot of this window. & pause & exit /b 1)
)
echo.
echo Starting. Your browser will open in a few seconds.
echo Keep this window open. Close it to stop the website.
echo.
if not defined NO_BROWSER start "" /min powershell -NoProfile -WindowStyle Hidden -Command "for($i=0;$i -lt 90;$i++){try{$c=New-Object Net.Sockets.TcpClient('localhost',3000);$c.Close();Start-Process 'http://localhost:3000';break}catch{Start-Sleep 1}}"
call npm run demo
echo.
echo The website has stopped. If that was unexpected, send a screenshot of this window.
pause