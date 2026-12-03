@echo off
cd /d "%~dp0"
npx --yes tailwindcss@3.4.17 -c tailwind.config.cjs -i tw-input.css -o assets/tw.css --minify
