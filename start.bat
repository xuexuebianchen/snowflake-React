@echo off
REM 雪花酥React项目启动脚本
echo 正在启动雪花酥React项目...

REM 启用延迟环境变量扩展
setlocal enabledelayedexpansion

REM 检查当前目录是否有package.json
echo 检查package.json文件...
if not exist "package.json" (
    echo 错误：package.json文件不存在
    echo 请确保您在正确的React项目目录中运行此脚本
    pause
    exit /b 1
)

echo package.json文件存在

REM 检查是否已安装依赖
echo 检查依赖目录...
if not exist "node_modules" (
    echo 检测到未安装依赖，正在安装...
    npm install
    if !errorlevel! neq 0 (
        echo 依赖安装失败
        pause
        exit /b 1
    )
    echo 依赖安装完成
)

REM 检查3000端口是否被占用
echo 检查3000端口占用情况...
netstat -ano | findstr :3000 >nul 2>nul
if !errorlevel! equ 0 (
    echo 检测到3000端口被占用，正在关闭占用的程序...
    REM 获取占用3000端口的进程ID
    for /f "tokens=5" %%i in ('netstat -ano ^| findstr :3000') do (
        set "pid=%%i"
        REM 检查是否是有效的数字PID
        echo %%i | findstr /r "^[0-9][0-9]*$" >nul
        if !errorlevel! equ 0 (
            REM 关闭该进程
            taskkill /f /pid %%i >nul 2>nul
            if !errorlevel! equ 0 (
                echo 已关闭占用3000端口的程序（PID: %%i）
            ) else (
                echo 关闭进程PID: %%i失败，可能是权限不足或进程已结束
            )
        )
    )
)

REM 启动开发服务器
echo 依赖检查完成，正在启动开发服务器...
start "雪花酥React项目" npm start

REM 自动打开浏览器访问项目
echo 正在打开浏览器访问项目...
start "" http://localhost:3000/

REM 等待用户输入后退出
echo 项目已启动，请按任意键退出...
pause >nul
