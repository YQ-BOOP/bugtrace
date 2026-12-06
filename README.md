# BugTrace 0.4.0

BugTrace 是一款面向 JavaScript / TypeScript、Python 和 Java 的本地优先代码缺陷扫描工具。代码只在本机处理，不上传服务器。

- 公网应用：https://yq-boop.github.io/bugtrace/
- GitHub 仓库：https://github.com/YQ-BOOP/bugtrace
- 最新发布：https://github.com/YQ-BOOP/bugtrace/releases/tag/v0.4.0

## 主要功能

- 粘贴代码、导入单个文件或导入整个项目目录
- JavaScript / TypeScript、Python、Java 自动识别
- 15 条安全、可靠性、质量规则
- 扫描前屏蔽字符串和注释，减少正则误报
- 单个项目最多扫描 120 个代码文件，跳过 `node_modules`、`.git`、`dist`、`build` 等目录
- 问题列表显示文件、行号、严重程度和规则
- 点击问题可自动切换到对应项目文件
- 修复示例、复制修复、标记已处理
- Markdown 报告导出，项目扫描会包含文件列表
- 最近 12 次本地扫描历史
- PWA 安装、离线缓存和手机底部导航
- 标准安装、开始菜单入口和卸载脚本
- 自动化规则测试、发布检查、GitHub Actions CI 和 GitHub Pages 部署工作流

## Windows 安装

也可以双击 `安装 BugTrace.cmd`。命令行安装方式：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/install.ps1
```

安装脚本默认把桌面和开始菜单入口指向公网 HTTPS 版本，后续 Pages 更新会自动生效。安装脚本会：

- 把程序复制到 `%LOCALAPPDATA%\Programs\BugTrace`
- 创建桌面快捷方式
- 创建开始菜单入口
- 创建卸载快捷方式

卸载可运行 `scripts/uninstall.ps1`，或使用开始菜单中的“卸载 BugTrace”。

## 本地运行

```powershell
node server.js
```

打开 `http://127.0.0.1:47823/`。也可以双击 `启动 BugTrace.cmd`。

PWA 的 Service Worker 必须通过 localhost 或 HTTPS 使用，不能直接依赖 `file://` 安装。

## 测试与发布

```powershell
npm test
npm run check
npm run build
```

- `npm test`：运行规则回归测试。
- `npm run check`：检查版本、清单、脚本语法、资源文件和服务缓存。
- `npm run build`：生成 `release/site` 和 `release/BugTrace-PWA-v0.4.0.zip`。
- `release/SHA256SUMS.txt`：发布包校验值。

## 发布到网络

### GitHub Pages

仓库已经包含 `.github/workflows/deploy-pages.yml`。将项目推送到 GitHub，启用 Pages，并使用 `GitHub Actions` 作为部署来源即可。推送 `v*` 标签或手动运行 `Deploy PWA to GitHub Pages` 工作流会发布 PWA。

### Netlify

1. 打开 https://app.netlify.com/drop
2. 上传 `release/site` 目录或发布 ZIP
3. 使用 Netlify 生成的 HTTPS 地址安装手机和桌面 PWA

`_headers` 和 `netlify.toml` 已包含缓存与安全头配置。

### Vercel

```powershell
npx vercel --prod
```

`vercel.json` 已包含 PWA 相关响应头。

### Cloudflare Pages

将 `release/site` 作为静态站点上传，构建命令留空，输出目录设置为 `/`。

## 应用商店

- Microsoft Store：可将线上 PWA 通过 PWA Builder 生成 MSIX 包，再提交 Partner Center。
- Google Play：可使用 PWABuilder 或 Bubblewrap 生成 Trusted Web Activity。
- Apple App Store：需要 Capacitor / Swift 原生壳和 Apple Developer 账号。

正式上架仍需要：代码签名证书、开发者账号、支持邮箱、最终 HTTPS 地址、公网隐私政策 URL 和各平台截图。

## 项目结构

- `index.html`：应用界面
- `styles.css`：桌面与手机布局
- `scanner.js`：可独立测试的规则引擎
- `app.js`：交互、项目扫描、历史、报告和 PWA
- `manifest.webmanifest`：PWA 安装清单
- `sw.js`：离线缓存
- `tests/`：规则回归测试
- `scripts/`：检查、构建、安装和卸载脚本
- `.github/workflows/`：CI 与 GitHub Pages 发布
- `icons/`、`screenshots/`：安装图标与商店截图
- `privacy.html`：隐私说明

## 当前边界

规则引擎仍然是行级启发式扫描，不是完整 AST 或跨文件数据流分析。它可以发现明显风险，但不能替代 Semgrep、ESLint、Bandit、CodeQL、单元测试和人工代码审查。





