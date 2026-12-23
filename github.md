# Zynk — GitHub Deployment Guide

This guide covers two ways to deploy **Zynk** using GitHub:
1. **GitHub Pages** — Host the live web app directly from a GitHub repository.
2. **GitHub Actions + Releases** — Automatically build `zynk-app.exe` + `Start-Zynk.bat` in the cloud from a **private** repository so you can distribute the `.exe` to clients without exposing source code.

---

## Step 1: Push Zynk to a Private GitHub Repository

1. Verify `.gitignore` includes `.env` (already configured in `.gitignore`) so your `DATABASE_URL` and `LOCAL_DATABASE_URL` passwords are never committed.
2. Initialize Git and push to GitHub from `c:\Users\HP\OneDrive\Documents\zynk`:

```powershell
git init
git add .
git commit -m "Initial Zynk release"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

> **Tip:** Keep the repository **Private** on GitHub if you don't want your source code publicly visible.

---

## Option A: Deploy Live Web App with GitHub Pages

Because Zynk is a static HTML/CSS/ES-Module application (`index.html` → `login.html` → `app.html`), it runs directly on GitHub Pages:

1. Open your repository on GitHub → **Settings** → **Pages**.
2. Under **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` / `/ (root)`
3. Click **Save**.
4. After ~1–2 minutes, GitHub will publish your live URL:
   ```text
   https://<YOUR_USERNAME>.github.io/<YOUR_REPO>/login.html
   ```
5. Every `git push` to `main` automatically updates the live site.

> **Note:** GitHub Pages on a free GitHub plan requires the repository to be **Public**. For a **Private** site, use **GitHub Pro/Team** or **Option B** below.

---

## Option B: Auto-Build `.exe` + `.bat` via GitHub Actions (Private Repo)

If you want to keep your source code in a **Private** repository and download a ready-to-run `zynk-app.exe` + `Start-Zynk.bat` for clients:

1. Create `.github/workflows/build-exe.yml` in your repository:

```yaml
name: Build Zynk Windows EXE

on:
  push:
    tags:
      - 'v*'
  workflow_dispatch:

jobs:
  build:
    runs-on: windows-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Prepare & obfuscate dist
        shell: pwsh
        run: |
          mkdir build\dist
          robocopy . build\dist *.html *.css *.js *.svg /S /XD .git .github build
          npm install --prefix build javascript-obfuscator @yao-pkg/pkg mime-types
          npx --prefix build javascript-obfuscator build\dist\js --output build\dist\js --compact true --self-defending true
          npx --prefix build javascript-obfuscator build\dist\modules --output build\dist\modules --compact true --self-defending true

      - name: Create server.js & package.json
        shell: pwsh
        run: |
          @'
          const http = require('http');
          const fs = require('fs');
          const path = require('path');
          const mime = require('mime-types');
          const { exec } = require('child_process');

          const PORT = 8000;
          const DIST_DIR = path.join(__dirname, 'dist');

          http.createServer((req, res) => {
            const cleanUrl = (req.url || '/').split('?')[0];
            let filePath = path.join(DIST_DIR, cleanUrl === '/' ? 'login.html' : cleanUrl);
            if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
              filePath = path.join(DIST_DIR, 'login.html');
            }
            res.writeHead(200, { 'Content-Type': mime.lookup(filePath) || 'application/octet-stream' });
            fs.createReadStream(filePath).pipe(res);
          }).listen(PORT, '0.0.0.0', () => exec(`start http://localhost:${PORT}/login.html`));
          '@ | Set-Content build\server.js

          @'
          {
            "name": "zynk-app",
            "version": "1.0.0",
            "main": "server.js",
            "bin": "server.js",
            "pkg": { "assets": ["dist/**/*"], "targets": ["node18-win-x64"] }
          }
          '@ | Set-Content build\package.json

          @'
          @echo off
          cd /d "%~dp0"
          start "" /B "%~dp0zynk-app.exe"
          timeout /t 2 /nobreak >nul
          start "" "http://localhost:8000/login.html"
          '@ | Set-Content build\Start-Zynk.bat

      - name: Compile zynk-app.exe
        shell: pwsh
        run: |
          cd build
          npx @yao-pkg/pkg . --output zynk-app.exe

      - name: Upload Build Artifact
        uses: actions/upload-artifact@v4
        with:
          name: zynk-windows-client
          path: |
            build/zynk-app.exe
            build/Start-Zynk.bat
```

2. Push the workflow to GitHub, open the **Actions** tab → **Build Zynk Windows EXE** → **Run workflow**.
3. Download the `zynk-windows-client` zip containing only `zynk-app.exe` and `Start-Zynk.bat` and deploy it to your client's machine.
