# BugTrace 商店发布指南

## 当前公开地址

- PWA：https://yq-boop.github.io/bugtrace/
- 隐私政策：https://yq-boop.github.io/bugtrace/privacy.html
- 支持与问题反馈：https://github.com/YQ-BOOP/bugtrace/issues
- GitHub Release：https://github.com/YQ-BOOP/bugtrace/releases/tag/v0.4.0

## 推荐顺序

1. Microsoft Store：PWA 能力最匹配，发布成本最低。
2. Google Play：可以用 TWA 包装，但需要 Android 签名和 Digital Asset Links。
3. Apple App Store：必须做原生壳，审核风险最高，建议最后处理。

## 一、Microsoft Store

### 需要准备

- Microsoft Partner Center 开发者账号
- 公开应用名称：BugTrace
- 应用短描述、完整描述、关键词
- 隐私政策 URL
- 支持 URL 或支持邮箱
- 1024×1024 图标
- 至少一张合格的桌面截图

现成资源：

- 1024 图标：`icons/icon-1024.png`
- 桌面截图：`screenshots/desktop.png`
- 商店文案：`STORE_LISTING.md`

### 操作步骤

1. 登录 Microsoft Partner Center：https://partner.microsoft.com/dashboard
2. 创建新应用并预留名称 `BugTrace`。
3. 在应用中复制 Package Identity / Publisher 信息。
4. 打开 PWABuilder：https://www.pwabuilder.com/
5. 输入 `https://yq-boop.github.io/bugtrace/`。
6. 选择 Windows 包，按 Partner Center 的身份信息生成 MSIX。
7. 回到 Partner Center 上传 MSIX。
8. 填写年龄分级、隐私政策、支持链接、截图和商店文案。
9. 提交认证。

注意：Store 提交包由 Microsoft Store 负责最终分发签名。若要作为站外旁加载安装包分发，则需要可信 Authenticode 代码签名证书。

## 二、Google Play

建议包名：

```text
io.github.yqboop.bugtrace
```

### 需要准备

- Google Play Console 开发者账号
- 身份、税务和付款资料
- Android 上传签名密钥
- TWA 或 Android 包
- `.well-known/assetlinks.json`
- 至少 2 张手机截图
- Data safety、内容分级和广告声明

### 操作步骤

1. 登录 Google Play Console：https://play.google.com/console
2. 创建应用，填写默认语言、应用名和类型。
3. 使用 PWABuilder 或 Bubblewrap 包装：
   - Start URL：`https://yq-boop.github.io/bugtrace/`
   - Package ID：`io.github.yqboop.bugtrace`
   - 生成 AAB 和签名密钥。
4. 安全备份 keystore、alias 和密码，不能提交到 GitHub。
5. 取得签名证书的 SHA-256 指纹。
6. 生成 Digital Asset Links，并确保最终部署在域名根目录：
   `https://<你的域名>/.well-known/assetlinks.json`
7. 上传 AAB 到内部测试轨道。
8. 在真机上验证地址栏隐藏、图标和离线能力。
9. 完成 Data safety、内容分级、截图和应用说明。
10. 提交正式审核。

重要：当前默认地址是 GitHub Pages 的项目子路径。TWA 校验要求文件位于域名根目录。如果继续使用 `yq-boop.github.io`，需要额外建立 `YQ-BOOP.github.io` 用户站点仓库来提供 `/.well-known/assetlinks.json`；更稳妥的方案是绑定自定义域名。

可以通过以下命令生成模板：

```powershell
node scripts/generate-assetlinks.js "AA:BB:CC:...:FF"
```

生成后必须再部署到域名根目录。

## 三、Apple App Store

PWA 不能直接作为 App Store 应用提交。需要：

- Apple Developer Program 账号
- App Store Connect 应用记录
- macOS/Xcode 或带 Xcode 的云端构建
- iOS Distribution Certificate
- Provisioning Profile
- Capacitor / Swift 原生壳
- iPhone 和 iPad 商店截图

### 推荐路线

1. 用 Capacitor 创建 iOS 工程，承载现有 PWA。
2. 增加至少一项原生能力，例如本地文件选择、系统分享或离线诊断，降低 App Review 4.2 “仅网页壳”风险。
3. 在 Xcode 中设置 Bundle ID、版本号、签名和隐私清单。
4. 通过 Xcode 或 Codemagic 等 macOS 云构建导出 IPA。
5. 在 App Store Connect 填写隐私、分级、支持、截图和审核说明。
6. 提交 TestFlight，再申请正式审核。

如果暂时没有 Apple 开发账号，建议先让 iPhone 用户通过 Safari“添加到主屏幕”安装 PWA，不必急着做 App Store 包。

## 还需要你补充的资料

- 对外显示的开发者或公司名称
- 支持邮箱
- 所在国家或地区
- 是否收费、是否包含内购
- Microsoft / Google / Apple 开发者账号
- Android 签名密钥
- （可选）自定义域名
- 商店截图是否使用当前中文界面，还是需要英文版截图

## 代码签名说明

- Windows 站外安装：需要可信 Authenticode 证书。
- Microsoft Store：提交 Store 包，由 Store 分发签名。
- Google Play：使用 Play App Signing 和上传密钥。
- Apple：需要 Apple Distribution Certificate 和 Provisioning Profile。

所有密钥、密码和证书都不能提交到 GitHub。建议存放在密码管理器或专门的加密证书库中。
