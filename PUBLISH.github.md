## 已踩到的坑（CI 实测）

- **tag 构建会尝试自动发布**：electron-builder 检测到当前提交带 tag 就进入 "Implicit publishing"，但没有 `GH_TOKEN` 直接失败（`GitHub Personal Access Token is not set`）。工作流里已改成 `electron-builder --win portable nsis --publish never` 并注入 `GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}`，发布交给 `softprops/action-gh-release`。以后自己写 workflow 也要带 `--publish never`。
- **凭据回调页报错不等于没登录**：`git push` 弹出的浏览器里 `127.0.0.1:<随机端口>/?code=...` 页面空白/控制台 404，是 Git Credential Manager 的本地回调页；授权其实已经完成并缓存。判断标准只有一条：`git push` / `git ls-remote origin` 是否成功。
- **改过 workflow 要重推标签**：修改 `.github/workflows/release.yml` 后，工作流按 tag 指向的那次提交里定义执行。做法是先 `git push origin :refs/tags/vX` 删远端标签 → 提交修复推 main → 本地重建同名标签再推。
# 发布到 GitHub

工程 `D:\Doubao\MiniPost` 已经初始化好本地仓库（分支 `main`，首次提交完成，跟踪 70 个源文件，`.git` 只有约 2 MB）：

- `.gitignore` 已排除 `node_modules/`、`dist/`、`tests/.tmp*/` 和测试截图 —— 2200 MB 的 `dist` 与 366 MB 的 `node_modules` 不进仓库，可执行文件走 **Releases**。
- `.gitattributes` 统一 LF（`.bat` 保留 CRLF），避免 Windows 换行噪声。
- 已有 `LICENSE`（MIT）、`README.md`（中文）、`FEATURES.en.md`（英文功能说明）。
- 已备好 `.github/workflows/release.yml`：推一个 `v*` 标签，GitHub 自动构建并挂出便携版 + 安装包。

下面三种发布方式，任选其一。**仓库名建议 `moveesepost`**，与 `package.json` 的 name 一致。

---

## 方式 A：网页建库 + 命令行推送（最稳，不需要装东西）

1. 打开 <https://github.com/new>，填 Repository name `moveesepost`，选 **Private 或 Public**，**不要**勾 "Add a README / .gitignore / license"（本地已经有），点 Create repository。
2. 回到 PowerShell：

```powershell
cd D:\Doubao\MiniPost
git remote add origin https://github.com/<你的用户名>/moveesepost.git
git push -u origin main
```

3. 首次推送会弹浏览器登录（Git Credential Manager）或要求用户名 + **Personal Access Token**（密码框里不能用账号密码）。要发 token：GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token，勾 `repo` 即可。

## 方式 B：装 GitHub CLI，一条命令建库并推送

```powershell
winget install --id GitHub.cli -e
gh auth login          # 选 GitHub.com → HTTPS → Login with a web browser
cd D:\Doubao\MiniPost
gh repo create moveesepost --private --source=. --remote=origin --push
```

`--private` 换 `--public` 即公开仓库。

## 方式 C：SSH

```powershell
ssh-keygen -t ed25519 -C "moveesepost"     # 一路回车
Get-Content $env:USERPROFILE\.ssh\id_ed25519.pub | Set-Clipboard
# 粘到 GitHub → Settings → SSH and GPG keys → New SSH key
cd D:\Doubao\MiniPost
git remote add origin git@github.com:<你的用户名>/moveesepost.git
git push -u origin main
```

---

## 发第一个版本（把 exe 挂到 Releases）

代码进仓库后，把 1.20.1 的两个构建产物作为 Release 附件上传（**不要 commit 进 git**，单文件 86–87 MB，二进制进版本库会让仓库永久膨胀）：

### 打标签

```powershell
cd D:\Doubao\MiniPost
git tag -a v1.20.1 -m "MoveSee Post 1.20.1"
git push origin v1.20.1
```

### 上传附件（二选一）

**用 gh（推荐）**

```powershell
gh release create v1.20.1 `
  "dist\MoveSeePost-1.20.1-portable.exe" `
  "dist\MoveSeePost-1.20.1-setup.exe" `
  --title "MoveSee Post 1.20.1" `
  --notes "Tab contrast fixed across all three themes; English feature overview; NSIS installer added."
```

**用网页**：仓库 → Releases → Draft a new release → 选/新建标签 `v1.20.1` → 标题 + 说明 → 把两个 exe 拖进 "Attach binaries" → Publish release。

发布后附件直链形如
`https://github.com/<用户名>/moveesepost/releases/download/v1.20.1/MoveSeePost-1.20.1-setup.exe`，可以直接放进 README 的下载段落。

### 之后每个版本

```powershell
# 1) 改 package.json 版本 → 打包
npm run dist
npm run dist:setup
# 2) 提交 + 推代码
git add -A; git commit -m "1.21.0: ..."; git push
# 3) 打标签发版
git tag -a v1.21.0 -m "MoveSee Post 1.21.0"; git push origin v1.21.0
gh release create v1.21.0 "dist\MoveSeePost-1.21.0-portable.exe" "dist\MoveSeePost-1.21.0-setup.exe" --title "MoveSee Post 1.21.0" --generate-notes
```

---

## 自动化：让 GitHub 自己打包发版

`.github/workflows/release.yml` 已就位。只要推 `v*` 标签，`windows-latest` 上会跑 `npm ci` → `electron-builder --win portable nsis` → 把两个 exe 挂到对应 Release，**不需要配任何 secret**（用的是内置 `GITHUB_TOKEN`，`permissions: contents: write` 已声明）。

也就是说上一步的 `git tag + git push`（或网页上点 "Generate release"）之后什么都不用做，两三分钟后 Release 里就有安装包了；本地就不用每次 `npm run dist:setup`。

> 若仓库是 Private，Actions 分钟数计入额度；公开仓库免费。
> 代码签名未配置（`no code signing certificate configured`），用户首次运行 Windows SmartScreen 会提示"未知发布者"。要去掉提示需买代码签名证书（OV/EV），在 `win.certificateFile` + `certificatePassword` 或 CI secret 里接入。

---

## 几个容易踩的点

- **不要 `git add dist`**：`.gitignore` 已经挡住，如果之前手动 `git add -f` 过，用 `git rm -r --cached dist` 清掉。
- **数据文件不要进仓库**：`%APPDATA%\MiniPost\minipost-data.json` 在用户目录，本来就不在工程里；如有调试用导出文件请自行忽略。
- **中文文件名**：仓库里 `启动WS服务.bat`、`examples\WebSocket示例.json` 带中文，Git 默认转义显示（`"\345\220\257..."`）。想按原名显示：`git config core.quotepath false`。
- **大文件告警**：GitHub 单文件硬上限 100 MB，超过会直接拒绝 push —— 这也是 exe 只能走 Releases 的原因。

