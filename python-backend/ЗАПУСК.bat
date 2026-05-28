@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ========================================
echo   NeuralTrident - Запуск бэкенда
echo ========================================
echo.

REM Проверяем, есть ли venv
if not exist "venv" (
    echo [!] Виртуальное окружение не найдено. Создаю...
    python -m venv venv
    echo [+] venv создано
    echo.
)

REM Активируем venv
echo [*] Активация виртуального окружения...
call venv\Scripts\activate.bat

REM Устанавливаем зависимости
echo [*] Установка зависимостей...
pip install -r requirements.txt -q
echo [+] Зависимости установлены
echo.

REM Запускаем сервер
echo [*] Запуск сервера на порту 8081...
echo [+] Swagger UI: http://localhost:8081/docs
echo.
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8081
