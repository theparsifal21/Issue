@echo off
cd /d "%~dp0"
if "%~1"=="" (
  if exist "series\" (
    py -3 serve_library.py
  ) else (
    echo Drag your series folder onto this BAT file, or run serve_library.py with its path.
  )
) else (
  py -3 serve_library.py "%~1"
)
pause
