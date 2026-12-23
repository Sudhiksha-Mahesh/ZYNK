# Zynk — Client Machine Deployment Guide (`.exe` + `.bat`)

This guide explains how to package **Zynk** into a standalone Windows executable (`zynk-app.exe`)—without exposing raw HTML, CSS, or JavaScript source files on the client's machine—and launch it using a batch file (`Start-Zynk.bat`).

---

## Deployment Architecture

Instead of copying the `js/`, `modules/`, `css/`, and `.html` source folders to the client machine:
1. **Minify / Obfuscate** the frontend assets into a temporary `dist/` build folder.
2. **Embed** `dist/` inside a single compiled `zynk-app.exe` using `@yao-pkg/pkg` (a lightweight Node.js binary packager with an embedded HTTP server).
3. **Deliver only 2 files** to the client machine:
   - `zynk-app.exe` (contains the compiled server + embedded app assets)
   - `Start-Zynk.bat` (starts `zynk-app.exe` and opens Zynk in the browser)

---

## Step 1: Prepare Build Tools (On Your Developer Machine)

Install Node.js (v18+ or v20+ LTS), then install the bundler/packager tools in a temporary build folder (outside the client's deliverable):

```powershell
mkdir C:\zynk-build
cd C:\zynk-build
npm init -y
npm install esbuild javascript-obfuscator @yao-pkg/pkg mime-types
```

---

## Step 2: Minify & Obfuscate the Frontend (`dist/`)

Copy your Zynk project assets into `C:\zynk-build\dist` (excluding `.env`, `.git`, `supabase_schema.sql`, `*.md`, and `google_drive_uploader.gs`), then obfuscate the JavaScript files in `dist/js` and `dist/modules`:

```powershell
# Copy web assets only
robocopy "c:\Users\HP\OneDrive\Documents\zynk" "C:\zynk-build\dist" *.html *.css *.js *.svg /S /XD .git node_modules

# Obfuscate JS files in dist/js and dist/modules
npx javascript-obfuscator C:\zynk-build\dist\js --output C:\zynk-build\dist\js --compact true --self-defending true
npx javascript-obfuscator C:\zynk-build\dist\modules --output C:\zynk-build\dist\modules --compact true --self-defending true
```

> **Note:** `js/supabase-config.js` and `js/drive-config.js` are bundled inside `dist/js` and will be compiled into the `.exe` binary.

---

## Step 3: Create the Embedded Server Entry (`server.js`)

Create `C:\zynk-build\server.js`:

```javascript
const http = require('http');
const fs = require('fs');
const path = require('path');
const mime = require('mime-types');
const { exec } = require('child_process');

const PORT = 8000;
const HOST = '0.0.0.0'; // Accessible locally and over LAN
const DIST_DIR = path.join(__dirname, 'dist');

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST_DIR, cleanUrl === '/' ? 'login.html' : cleanUrl);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'login.html');
  }

  const contentType = mime.lookup(filePath) || 'application/octet-stream';
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end('Internal Server Error');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Zynk running at http://localhost:${PORT}/login.html`);
  exec(`start http://localhost:${PORT}/login.html`);
});
```

---

## Step 4: Configure `package.json` & Build `zynk-app.exe`

Update `C:\zynk-build\package.json` to bundle `dist/**/*` inside the executable:

```json
{
  "name": "zynk-app",
  "version": "1.0.0",
  "main": "server.js",
  "bin": "server.js",
  "pkg": {
    "assets": [
      "dist/**/*"
    ],
    "targets": [
      "node18-win-x64"
    ]
  }
}
```

Compile the single executable:

```powershell
cd C:\zynk-build
npx @yao-pkg/pkg . --output zynk-app.exe
```

This generates `C:\zynk-build\zynk-app.exe` with all HTML, CSS, JS, and SVG files embedded inside the binary.

---

## Step 5: Create the Batch Launcher (`Start-Zynk.bat`)

Create `Start-Zynk.bat` alongside `zynk-app.exe`:

```bat
@echo off
title Zynk Business Suite
cd /d "%~dp0"

echo Starting Zynk...
start "" /B "%~dp0zynk-app.exe"

timeout /t 2 /nobreak >nul
start "" "http://localhost:8000/login.html"
```

---

## Step 6: Deploy to the Client's Machine

1. Create a folder on the client's PC, e.g., `C:\Program Files\Zynk\` (or `C:\Zynk\`).
2. Copy **only** these two files into that folder:
   - `zynk-app.exe`
   - `Start-Zynk.bat`
3. *(Optional)* Right-click `Start-Zynk.bat` → **Send to → Desktop (create shortcut)** so the client can launch Zynk with a single double-click.
4. *(Optional — For LAN / Multi-Device Access)* Run PowerShell **as Administrator** on the client's host PC to allow port `8000`:
   ```powershell
   New-NetFirewallRule -DisplayName "Zynk App" -Direction Inbound -Protocol TCP -LocalPort 8000 -Action Allow
   ```
   Other devices on the same Wi-Fi/LAN can then open `http://<HOST_IPV4>:8000/login.html`.
