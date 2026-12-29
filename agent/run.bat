@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PYTHONUTF8=1
python agent.py >> log.txt 2>&1
