@echo off
chcp 65001 >nul
echo ========================================
echo    设置开机自动启动服务器
echo ========================================
echo.
echo 这将在开机时自动启动服务器
echo 之后你只需要打开浏览器访问 http://localhost:3000
echo.
pause

set "STARTUP_FOLDER=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "SCRIPT_PATH=%~dp0自动启动服务器.bat"

echo 正在创建启动项...
copy "%SCRIPT_PATH%" "%STARTUP_FOLDER%\雪花酥系统自启.bat" >nul

if errorlevel 1 (
    echo [错误] 创建失败
    pause
    exit /b 1
)

echo.
echo ========================================
echo    设置成功！
echo ========================================
echo.
echo 下次开机后，服务器会自动启动
echo 等待15秒后会自动打开浏览器
echo.
echo 如需取消自启，请删除：
echo %STARTUP_FOLDER%\雪花酥系统自启.bat
echo.
pause

