@echo off
chcp 65001 >nul
title MiniPost WebSocket 演示服务
cd /d "%~dp0"
node "%~dp0ws-demo-server.js" %1
echo.
echo 服务已退出，按任意键关闭窗口
pause >nul
