# 设计师作品档案 + 报价选择网站

纯静态站点：作品档案展示、报价勾选与实时估算、报价单生成/复制/打印，后台用 Decap CMS 直接在网页里改数据。

- 托管：**GitHub Pages**（无后端、无数据库、无付费服务）
- 后台：**Decap CMS v3**，入口 `/admin/`
- 前台：原生 HTML / CSS / JavaScript，移动端适配
- 数据：`data/quote_items.json`（报价项目）、`data/site.json`（网站设置）
- 计算：全部在浏览器里完成

> 版权说明：版式结构参考了档案式作品集的常见做法（列表行、编号、细线），报价交互参考了「勾选组合 → 实时合计」的通用思路。仓库里的代码、文案、示例数据都是新写的，**没有复制参考站的代码、图片、品牌名或文案**。

---

## 一、目录结构

```
/
├── index.html            首页：定位语、分类入口、精选作品、报价入口
├── quote.html            报价页：单选 + 多选 + 折扣 + 生成/复制/打印
├── works.html            作品列表：按类别筛选
├── about.html            关于我、合作流程、联系方式
├── admin/
│   ├── index.html        Decap CMS 入口（加载 CDN 上的 v3）
│   └── config.yml        后台配置：仓库、分支、OAuth 代理、两个数据文件
├── data/
│   ├── quote_items.json  报价项目（后台可编辑）
│   └── site.json         网站标题、微信、邮箱、报价说明（后台可编辑）
├── images/
│   └── uploads/          后台上传的图片落在这里（现在是空目录）
├── assets/
│   ├── style.css         全站样式（含打印样式、移动端断点）
│   ├── quote.js          报价页逻辑：读取 JSON → 计算 → 生成/复制/打印
│   ├── site.js           读取 site.json，填充标题与联系方式
│   └── works.js          作品示例数据 + 首页精选 / 作品页筛选
└── README.md
```

`assets/site.js` 和 `assets/works.js` 是在你给的骨架之外加的两个小文件：一个负责把 `site.json` 里的标题和联系方式填到页面，一个放静态作品示例数据。技术路线没变，仍然是无构建、无依赖的原生静态站点；不想用可以直接把内容内联回各页面。

---

## 二、本地预览

报价页要读 `data/*.json`，**不能直接双击 HTML**（`file://` 会被浏览器拦截）。用任意静态服务器：

```bash
# 方式 1（需要 Node）
npx serve .

# 方式 2（需要 Python）
python -m http.server 8000

# 方式 3：VS Code 装 Live Server 插件，右键 index.html → Open with Live Server
```

然后打开 `http://localhost:8000/`，报价页是 `http://localhost:8000/quote.html`。

---

## 三、部署到 GitHub Pages（仓库已建好）

- 仓库：`YEDOU-STUDIO/design-27`（Public，默认分支 `main`）
- 站点地址：<https://yedou-studio.github.io/design-27/>

> 注意：这个仓库里目前只有一份旧的 `admin/`（用的是文件夹式 collection）和一个只有标题的 README，和本站的单文件数据结构不兼容。上传时会被覆盖，属于正常情况。

### 1. 把文件传上去（不用装 Git）

1. 打开 <https://github.com/YEDOU-STUDIO/design-27/upload/main>
2. 在本机打开文件夹 `C:\Users\86155\Doubao\chats\2026-12-26\new-chat-1`
3. 把里面的全部内容（`index.html`、`quote.html`、`works.html`、`about.html`、`admin`、`data`、`assets`、`images`、`README.md`）整体拖到网页上传区
4. 底部写提交说明（例如 `deploy: 作品档案 + 报价站`），选 **Commit directly to the main branch**，点 `Commit changes`

> 拖的是文件夹本身，GitHub 会保留子目录结构；不要只拖单个文件，否则 `data/`、`assets/` 会被平铺到根目录。

### 2. 打开 Pages

仓库 → `Settings` → `Pages` → Source 选 **Deploy from a branch** → Branch 选 **main**、目录选 **/(root)** → `Save`。

等 1–2 分钟，访问 <https://yedou-studio.github.io/design-27/>。

（可选）在同一页面 `Custom domain` 填自己的域名。换域名后 OAuth App 的回调地址也要跟着改。

### 3. 用命令行推送（可选，需要先装 Git）

```bash
git init
git add .
git commit -m "init: 作品档案 + 报价站"
git branch -M main
git remote add origin https://github.com/YEDOU-STUDIO/design-27.git
git push -u origin main
```

（这台机器上还没装 `git`，也没有 `gh`，所以上面的拖拽上传是最快的方式。）


---

## 四、启用 `/admin/` 后台（关键一步）

**先说结论：** Decap CMS 用 GitHub backend 时，浏览器不能直接拿 GitHub 的 token，必须有一个 OAuth 中转服务（代理）。所以「打开 `/admin/` 能登录」的前提是：**你自己有一个代理域名**，并填进 `admin/config.yml`。

现在 `config.yml` 里 `repo` 已经填好了，只剩代理相关两行是占位符，登录会失败，这是预期的：

```yaml
repo: YEDOU-STUDIO/design-27
base_url: https://YOUR-OAUTH-PROXY.example.com   # 待填：你自己的代理域名
auth_endpoint: auth                              # 待确认：按代理实际路径
```

### 1. 创建 GitHub OAuth App

GitHub → 右上角头像 → `Settings` → 左侧最下 `Developer settings` → `OAuth Apps` → `New OAuth App`：

| 字段 | 填什么 |
| --- | --- |
| Application name | 随便，例如 `design-27-cms` |
| Homepage URL | `https://yedou-studio.github.io/design-27/` |
| Authorization callback URL | `https://<你的代理域名>/callback` |

创建后拿到 **Client ID** 和 **Client Secret**。Secret 只显示一次，记下来，**只放到代理服务的环境变量里，不要写进仓库**。

### 2. 部署你自己的 OAuth 代理

代理需要实现两个路径：

- `/auth`：跳转到 GitHub 授权页
- `/callback`：用 code 换 token，再 `postMessage` 回 `/admin/` 窗口

Decap 官方给了 Cloudflare Worker 模板（免费额度够个人用）：<https://github.com/sterlingwes/decap-proxy>。大致流程：

1. Cloudflare 控制台 → `Workers & Pages` → `Create` → 从模板或直接粘贴仓库里的 worker 代码；
2. 在 Worker 的 `Settings → Variables` 里加两个**加密变量**：
   - `GITHUB_CLIENT_ID` = 上一步的 Client ID
   - `GITHUB_CLIENT_SECRET` = 上一步的 Client Secret
3. 给 Worker 绑一个域名（例如 `decap-auth.你的域名`），记下完整域名。

> 也可以自己写一个等价的小服务（Vercel / 自建服务器都行），只要能处理 `/auth` 和 `/callback`。**不要**随手填网上来源不明的公共代理地址：那等于把仓库写权限交给陌生人。

### 3. 回填 `admin/config.yml`

```yaml
backend:
  name: github
  repo: YEDOU-STUDIO/design-27               # 已填好
  branch: main
  base_url: https://decap-auth.example.com   # 只写域名，不带路径
  auth_endpoint: auth                 # 官方示例为 auth，按你的代理实际路径改
```

提交后等 Pages 重新部署，访问 `https://<站点>/admin/`，点 `Login with GitHub` 授权即可进入。

> 另一个备选是 Netlify 的 Identity + git-gateway（不需要自己维护代理），但那会把站点依赖放到 Netlify，和你「不上付费平台」的要求冲突，所以这里不作为主方案。

### 4. 权限说明

能登录后台的人，必须是对这个仓库有 **push 权限**的 GitHub 账号。第一阶段只有你自己，所以 OAuth App 不需要额外限制。

---

## 五、后台怎么用

登录 `/admin/` 后左侧有两个入口：

**报价项目 → 报价项目列表**

- `名称`：前台卡片标题
- `类型`：`基础套餐`（前台是单选）/ `附加项`（前台是多选）
- `价格（元）`：整数，不带 ¥ 和逗号
- `说明`：一句话，写在标题下面
- `是否启用`：关掉就前台不显示（用来临时下架某项服务）
- `排序`：数字小的排前面。建议基础套餐 10、20、30，附加项 100、110、120，留出插入空间

**网站设置**

- `网站标题`：页头品牌名、页面标题后缀
- `联系微信` / `邮箱`：报价单底部、关于页的联系方式
- `报价说明`：报价单里的注意事项（付款、修改轮次、印刷费用等）

改完点右上 `Publish` → 生成一次 commit 到 `main` → GitHub Pages 自动重新部署（约 1 分钟）→ 刷新前台即可看到新价格。

新增一条报价项目：`项目` 列表底部点 `Add 项目`，填完保存即可；删掉的项目不会再出现在前台。

---

## 六、前台计算规则

1. 读取 `data/quote_items.json`，丢掉 `active: false` 的项目，按 `order` 升序排列；
2. `类型 = 基础套餐` 渲染成单选卡片（默认选中第一条），`类型 = 附加项` 渲染成复选框；
3. **小计 = 基础套餐价 + 所有已勾选附加项价之和**；
4. **预估价 = 小计 × 折扣系数**，四舍五入到整元；系数留空按 1 计算，非法值（≤0 或 >1）会提示并暂停计算；
5. 摘要区始终显示：`预估报价：¥XXXX 起，最终报价以需求确认后为准。`

例：基础视觉包 ¥1,600 + 单品包装 ¥800 + 详情页 ¥300 → 小计 ¥2,700，系数 0.85 → 预估 ¥2,295，优惠 ¥405。

**报价单生成**：按当前勾选生成带编号（`Q-日期-时分`）和日期的表格版报价单，同时生成一份纯文本；
**一键复制**：复制纯文本（优先 `navigator.clipboard`，失败回退 `execCommand`）；
**打印 / 导出 PDF**：调用浏览器打印，打印样式会隐藏页头、选项区、摘要区，只留 A4 排版的白底报价单。

---

## 七、换成你自己的作品和图片

第一阶段作品数据是 `assets/works.js` 里的静态数组（9 条示例），缩略图位置是 CSS 占位块（标注「示例图像」），没有放任何来历不明的图片。

替换步骤：

1. 把作品图放进 `images/uploads/`（也可以直接在后台传）；
2. 编辑 `assets/works.js`，每条改成你的真实项目：`id`（编号）、`title`、`cat`（分类）、`year`、`tags`、`blurb`（一句说明）、`featured`（是否上首页精选）；
3. 想显示真实缩略图，在 `cardHTML()` 里把 `.work-thumb` 的占位块换成 `<img src="images/uploads/xxx.jpg" alt="..." loading="lazy">`，同时给 `.work-thumb img` 加 `width:100%;height:100%;object-fit:cover`；
4. 首页分类卡片的数量文字（`2 件作品`）是手写的，改作品后顺手改一下，或者以后把分类计数也交给脚本算。

后续要把作品也搬进 CMS：在 `admin/config.yml` 里新增一个 file collection 指向 `data/works.json`，再让 `works.js` 改成 `fetch('data/works.json')`——结构和现在的报价数据一样。

---

## 八、后续接在线提交（第二阶段）

现在只做「生成 / 复制 / 打印」，不提交表单。要接的时候：

1. 在 Formspree 或金数据建一个表单，拿到提交地址（`https://formspree.io/f/xxxx`）；
2. 在 `quote.html` 的摘要区下面加一个 `<form action="..." method="POST">`，把姓名、联系方式、需求描述作为普通字段；
3. 把 `quote.js` 里 `buildSheet()` 算出的报价摘要写进一个隐藏字段（例如 `<input type="hidden" name="quote" id="quote-field">`），提交前一并赋值。

这样不需要任何后端，也不影响现有的静态结构。

---

## 九、常见问题

**页面显示「报价数据没能读出来」**
说明 JSON 没读到。检查是不是 `file://` 直接打开的（换本地服务器）、`data/` 路径是否被改、JSON 是否语法错误（少逗号最常见）。

**改了后台价格，前台还是旧的**
GitHub Pages 有 CDN 缓存。`quote.js` 和 `site.js` 请求时都带 `?v=时间戳` 并设了 `cache: 'no-store'`，一般刷新就有；还不行就等 1–2 分钟或强制刷新（Ctrl+F5）。也确认后台确实点了 `Publish`、仓库里能看到新 commit。

**`/admin/` 能打开但点登录没反应 / 报 invalid provider**
99% 是 `base_url` 没配或写错（别在 `auth_endpoint` 里塞 `?provider=github`，Decap 自己会拼查询串），或者代理的 `/callback` 地址和 OAuth App 里填的不一致。

**`/admin/` 一片空白**
CDN 没加载出来（网络问题），或 `config.yml` YAML 语法错误。把 `unpkg.com/decap-cms@^3.0.0` 换成固定版本（如 `@3.9.1`）可以避免 CDN 版本漂移带来的差异。

**手机上看报价页**
单列布局，摘要块会跟在选项下面；打印按钮在手机上会调起系统打印/分享面板。

---

## 十、需要你替换的占位符清单

| 位置 | 字段 | 现在是什么 |
| --- | --- | --- |
| `admin/config.yml` | `repo` | 已填 `YEDOU-STUDIO/design-27` |
| `admin/config.yml` | `base_url` | `https://YOUR-OAUTH-PROXY.example.com`（待填你的代理域名） |
| `admin/config.yml` | `auth_endpoint` | `auth`（按代理实际路径改） |
| `data/site.json` | `site_title` / `wechat` / `email` | `设计工作室` / `studio-wechat` / `hello@studio.example` |
| `assets/works.js` | 9 条示例作品 | 示例文案，需换成真实项目 |
| 各页面 | 首页定位语、关于页自我介绍 | 通用文案，按你的实际情况改 |

仓库里**没有任何** OAuth Client Secret，也不需要放。
