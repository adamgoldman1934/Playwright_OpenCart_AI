@echo off
setlocal
cd /d "%~dp0"

echo Installing dependencies...

call npm install dotenv
call npm install @faker-js/faker
call npm install luxon
call npm install ajv csv-parse xlsx
call npm install @axe-core/playwright
call npm install allure-playwright
call npm install -D @types/node
call npm install mysql2

echo Installing Playwright Chromium...
call npx playwright install chromium

echo Installation completed!
pause