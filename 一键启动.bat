@echo off
chcp 65001 >nul
echo 正在启动雪花酥系统...
echo.

cd /d "i:\zizhiAI\snowflake-React"

REM 检查端口是否已被占用
netstat -ano | findstr ":3000" >nul
if %errorlevel% equ 0 (
    echo 服务器已在运行，直接打开浏览器...
    start msedge http://localhost:3000
    exit
)

REM 启动服务器（最小化窗口）
echo 正在启动服务器...
start "雪花酥系统服务器" /min cmd /c "npm start"

REM 等待服务器启动
echo 等待服务器启动（约15秒）...
timeout /t 15 /nobreak >nul

REM 打开浏览器
echo 正在打开浏览器...
start msedge http://localhost:3000

echo.
echo 完成！浏览器已打开
echo 服务器在后台运行，关闭此窗口不影响使用
echo.

