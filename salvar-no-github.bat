@echo off
cd /d "%~dp0"

set GIT_EXE=C:\Program Files\Git\cmd\git.exe
set GIT_DIR_PATH=%CD%\.git-store
set WORK_TREE_PATH=%CD%

if not exist "%GIT_EXE%" (
  echo Git nao encontrado em "%GIT_EXE%".
  echo Reinstale o Git ou ajuste o caminho dentro deste arquivo.
  pause
  exit /b 1
)

echo Salvando alteracoes locais...
"%GIT_EXE%" --git-dir="%GIT_DIR_PATH%" --work-tree="%WORK_TREE_PATH%" add .
"%GIT_EXE%" --git-dir="%GIT_DIR_PATH%" --work-tree="%WORK_TREE_PATH%" commit -m "Atualizacao do ESTOQ"

echo.
echo Enviando para o GitHub...
"%GIT_EXE%" --git-dir="%GIT_DIR_PATH%" --work-tree="%WORK_TREE_PATH%" push -u origin main

echo.
pause
