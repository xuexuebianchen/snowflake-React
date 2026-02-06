@echo off
cd /d "i:\zizhiAI\snowflake-React"
start /min cmd /c "npm start"
timeout /t 15 /nobreak >nul
start msedge http://localhost:3000

