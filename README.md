<div align="center">
  <img src="assets/brand/still-logo.png" alt="Still Logo" width="120" />

  <h1>Still</h1>

  <p><strong>把静心、呼吸、自然声与一段安静的倒计时，放进同一处空间。</strong></p>

  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-22C55E?style=flat-square" alt="License: MIT" /></a>
    <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo SDK 58" />
    <img src="https://img.shields.io/badge/React%20Native-0.88-61DAFB?style=flat-square&logo=react&logoColor=20232A" alt="React Native 0.88" />
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/EAS-Build-4630EB?style=flat-square&logo=expo&logoColor=white" alt="EAS Build" />
    <img src="https://img.shields.io/badge/Android%20%C2%B7%20iOS%20%C2%B7%20Web-3B4A40?style=flat-square" alt="Android, iOS, Web" />
  </p>

  <p>
    <strong><a href="https://37ky92tyb9g0i9ta1bo.traesite.cn">在线体验</a></strong>
    ·
    <a href="https://expo.dev/accounts/jasonchan0654/projects/still/builds">APK 构建</a>
    ·
    <a href="https://github.com/ChanYiCYJ/Still/issues">问题反馈</a>
  </p>
</div>

---

Still 是一处完全离线的静心空间：选一段自然声，定一段时长，跟着呼吸光圈慢下来。它没有账号、没有云端、没有社交，也不需要一直盯着屏幕——你可以随时最小化，让声音和倒计时继续留在底部。

同一套代码运行在 Android、iOS 与 Web：移动端使用底部导航，桌面 Web 使用侧边栏。所有会话、偏好与日历记录都只留在这台设备上。

**快速导航：** [功能](#功能) · [快速开始](#快速开始) · [配置](#配置) · [播放器架构](#播放器架构) · [目录结构](#目录结构) · [常用脚本](#常用脚本) · [构建 Android APK](#构建-android-apk) · [部署 Web](#部署-web) · [数据与隐私](#数据与隐私) · [声音许可](#内置声音与许可)

## 功能

### 首页

- 按当前时间问候，展示每日主题与一段安静的引言
- 推荐一段声音与默认时长，一键开始静心
- 打开声音选择器即可换一段声音，不需要离开首页
- 没有任何播放会话时，页面保持干净，不显示播放器卡片

### 静心会话

- 选择声音与时长（3 / 5 / 10 / 15 / 20 / 30 分钟，或在设置中输入 1–180 分钟的自定义时长）后开始倒计时
- 中央按钮控制暂停与继续；暂停期间倒计时同步停止，不写入无效记录
- 右上角停止会真正结束音频，并保存本次静心
- 倒计时自然结束时自动收尾，回到首页并记录
- 如果声音无法播放（例如恢复备份后本机缺少音频文件），倒计时会暂停并显示原因，不会把静音时间记成一次静心
- 全程只使用一个 `expo-audio` 实例，切换声音不会叠加播放；静心进行中声音选择器不会抢占当前音频

### 沉浸式播放器

- 全屏自然场景作为背景，叠加暖白色遮罩，不使用黑色背景
- 两层呼吸光圈随设置中的节奏缓慢扩张与收缩
- 整个页面只有一个中央绿色播放 / 暂停按钮
- 顶部仅保留左上角最小化与右上角停止，没有进度条、切歌、快进快退或底部控制栏
- 声音名称、简短描述与剩余时间胶囊，构成安静的视觉层级

### 底部导航与迷你播放器

- 迷你播放器嵌入底部导航容器上方，与首页 / 日历 / 设置共用同一层圆角背景
- 显示封面、名称、「正在播放 / 已暂停 · 分类」、直接播放暂停与展开按钮
- 切换 Tab 时播放器始终存在，播放状态与倒计时不会被重置
- 没有会话时整块底座自动收起为普通 Tab 高度，不留空白
- 桌面 Web 的侧边栏底部提供同一播放器的紧凑版本

### 声音小集

- 19 首内置声音：8 首授权录音 / 作曲与 11 首原创程序化环境声
- 分类浏览、搜索、喜欢、最近听过与来源说明
- 导入个人 MP3、MP4、M4A、WAV、AAC、OGG，单文件上限 50 MB
- 原生端把文件复制到应用私有目录；Web 端持久化到 IndexedDB，刷新后仍可播放
- 每段声音的更多菜单中可查看作者、来源与许可

### 呼吸与节奏

- 自然、舒缓、均衡三套固定预设，吸气 / 停顿 / 呼气时长统一由预设定义
- 光圈动画与节奏参数实时联动，开启「减少动态效果」时保持静止
- 呼吸节奏同样作用于完整播放器与静心会话

### 日历与记录

- 月视图、每日详情与当月静心总量
- 只有有效静心超过 10 秒才会写入记录，暂停时间不计入
- 每条记录保留本地日期、开始 / 结束时间、有效秒数、内容标题与来源
- 月度目标（静心时长、次数、活跃天数）可在设置中调整，并随备份恢复
- 清除个人数据时一并清除历史

### 个性化与数据

- 跟随系统 / 浅色 / 深色三套外观，暖白与低饱和绿构成统一的自然色板
- English、简体中文、繁體中文三种语言，日期格式随之切换
- Android / iOS 支持每天晚上 8:00 的本地安静提醒；Web 端不提供推送
- JSON 备份与恢复设置、喜欢、最近听过与静心记录；音频文件本身不包含在备份中
- 恢复备份时会检查本机是否仍有对应音频：找不到的音频不会以“可播放”的样子出现，并会明确提示重新导入
- 恢复不会删除本机已有的音频文件（备份之后新导入的声音仍然保留在存储中，之后恢复含它的备份即可重新播放）；「清除个人数据」会连同整个音频存储一起清空

## 快速开始

### 1. 安装并启动

> [!IMPORTANT]
> 需要 Node.js `>= 20.19`（推荐 22 或 24），以及 Expo SDK 58 支持的 npm 版本。

```bash
npm install
npm start
```

终端会给出二维码与快捷键：按 `w` 打开 Web，按 `a` 启动 Android，按 `i` 启动 iOS。

### 2. 原生能力请使用开发构建

后台播放、锁屏信息、本地通知与文件选择器依赖原生模块，不要在 Expo Go 中假设它们可用。使用 `npx expo run:android`（或 macOS 上的 `npx expo run:ios`）生成并运行原生工程；仓库不手写维护 `android/` 与 `ios/`。

### 3. Web 预览

```bash
npm run web            # 开发服务器
npm run build:web      # 静态导出到 dist/
```

## 配置

| 项目 | 位置 | 说明 |
| --- | --- | --- |
| 主题 | 设置 → 外观 | 跟随系统、浅色或深色 |
| 语言 | 设置 → 语言 | English / 简体中文 / 繁體中文，日期同步切换 |
| 默认静心时长 | 设置 → 静心 | 3 / 5 / 10 / 15 / 20 / 30 分钟，或自定义 1–180 分钟 |
| 呼吸节奏 | 设置 → 呼吸节奏 | 自然 / 舒缓 / 均衡三套固定预设 |
| 月度目标 | 设置 → 月度目标 | 静心时长、次数与活跃天数，用于日历圆环 |
| 循环与音量 | 设置 → 你的声音 | 作用于 Still 中所有声音 |
| 声音小集 | 设置 → 声音小集 | 导入、喜欢、最近听过与来源 |
| 每日提醒 | 设置 → 每日安静提醒 | 本地 20:00 通知，仅 Android / iOS |
| 数据与存储 | 设置 → 数据与存储 | JSON 备份、恢复与清除个人数据 |

所有偏好都写入本机的 AsyncStorage 键 `still-local-v1`，不经过任何服务器。

## 播放器架构

会话状态与音频实例分离：音频唯一地留在 `AudioProvider`，倒计时与界面状态由 `PlayerSessionProvider` 管理。因此最小化只是隐藏界面，不会重建声音或丢失时间。

```text
点击「开始静心」
  → PlayerSessionProvider.startSession   建立会话、结束时间与静心记录器
  → AudioProvider.playTrack              复用唯一 expo-audio 实例，会话期间临时循环
  → PlayerOverlay                        全屏自然场景 + 呼吸光圈 + 时间胶囊
  → 左上角最小化                           viewMode = minimized，音频与倒计时继续
  → BottomNavigation / MiniPlayer        从全局会话读取状态，嵌入 Tab 底座
  → 停止 / 倒计时结束                      clearSession → 写入日历记录 → 移除迷你播放器
```

导航区域是一个整体容器：

```text
BottomNavigation
├── MiniPlayer        有会话时显示：封面、名称、状态、播放暂停、展开
└── TabBar            首页 / 日历 / 设置，保留选中态与原有导航逻辑
```

## 目录结构

```text
src/
├─ app/                    Expo Router 路由（首页、日历、设置、声音集、详情、介绍）
├─ components/             AppShell、BottomNavigation、FloatingTabBar 与共享 UI
├─ features/
│  ├─ audio/               声音目录、单一播放器、导入与详情
│  ├─ backup/              JSON 备份、校验与恢复编排
│  ├─ background/          自然背景、封面与主题映射
│  ├─ breathing/           呼吸节奏、预设与动画计算
│  ├─ calendar/            日历、静心记录与统计
│  ├─ onboarding/          首次进入引导
│  └─ player/              全局会话、全屏播放器、迷你播放器、呼吸光圈
├─ hooks/                  主题、视口、减少动态效果等
├─ i18n/                   en / zh-CN / zh-TW
├─ store/                  Zustand 持久化状态
├─ constants/              颜色、字体、排版与布局 token
└─ utils/                  时间与格式化辅助
assets/
├─ audio/                  内置 MP3 与 licenses.json
├─ brand/                  Still 标志与图标源文件
└─ images/                 声音封面与自然背景
```

## 常用脚本

| 命令 | 作用 |
| --- | --- |
| `npm start` | 启动 Expo 开发服务器 |
| `npm run web` | 以 Web 目标启动开发服务器 |
| `npm run android` | 启动并打开 Android |
| `npm run ios` | 启动并打开 iOS |
| `npm run typecheck` | 严格 TypeScript 检查 |
| `npm run lint` | Expo ESLint 检查 |
| `npm test` | 运行逻辑、记录与多语言校验测试 |
| `npm run build:web` | 生产静态导出到 `dist/` |

## 构建 Android APK

项目已通过 `app.json` 关联 Expo 账号 `jasonchan0654`，包名为 `space.still.quiet`，`eas.json` 预置了三种构建档位：

| Profile | 产物 | 用途 |
| --- | --- | --- |
| `development` | APK | 带开发客户端，本地调试 |
| `preview` | APK | 直接安装体验，内部测试 |
| `production` | AAB | Google Play 发布 |

```bash
npm install
npx eas-cli login              # 或设置 EXPO_TOKEN 供 CI 使用
npx eas-cli build -p android --profile preview
```

构建完成后，EAS 会给出构建页与 APK 下载 / 安装二维码。首次构建会在云端生成并保管 Android 签名，不需要把 keystore 放进仓库。

> [!NOTE]
> 本地只验证了 TypeScript、Lint、单元测试与 Web 导出。后台播放、锁屏控制、通知与文件选择器仍应在真机上走一遍。

## 部署 Web

```bash
npm run build:web
```

`dist/` 是完整的静态站点，可直接托管到任意静态服务。若托管方需要单页应用回退，请把未匹配路径重写到 `index.html`；Expo 已经为 `/`、`/calendar`、`/settings` 等路由生成静态入口。

当前示例部署：[37ky92tyb9g0i9ta1bo.traesite.cn](https://37ky92tyb9g0i9ta1bo.traesite.cn)

## 数据与隐私

- 没有账号、后端、云同步、广告、社交信息流或使用统计
- 会话、喜欢、最近听过、日历记录与偏好保存在本机；清除站点数据会一并清除
- 导入的原生音频复制到应用私有目录；Web 音频以 blob 存入 IndexedDB 数据库 `still-audio`
- 备份只包含设置与历史元数据，不包含音频文件本身；恢复会替换当前数据
- 在另一台设备恢复时，本机不存在的导入音频会被略过并给出提示，历史记录仍然保留
- 恢复时会同步本地提醒的实际状态：备份中的提醒偏好会被重新对齐到系统通知
- 页面切到后台、刷新或关闭不会自动删除记录，但浏览器隐私模式与系统清理不受应用控制

## 内置声音与许可

`assets/audio/` 中的文件都是真实 MP3，不是静音占位。授权录音经过解码与时长校验，程序化环境声由随机噪声模型合成；全部统一为 44.1 kHz 立体声 96 kbps，并做响度匹配，切换声音时不会忽大忽小。

| 声音 | 原作与作者 | 来源 | 许可 | 说明 |
| --- | --- | --- | --- | --- |
| Rain | “20260531 Raining in Bangkok 01” — kijjaz | [Freesound 856405](https://freesound.org/people/kijjaz/sounds/856405/) | CC0 1.0 | 0:00–5:00 片段 |
| Ocean | “ocean waves at cabo da roca portugal.wav” — Ninochka | [Freesound 440712](https://freesound.org/people/Ninochka/sounds/440712/) | CC0 1.0 | 完整片段 |
| Forest | “Forest Ambience 1.wav” — Fester993 | [Freesound 564436](https://freesound.org/people/Fester993/sounds/564436/) | CC0 1.0 | 完整片段 |
| Night | “Ambience Night Rural Campground New Zeala” — robotjay | [Freesound 518555](https://freesound.org/people/robotjay/sounds/518555/) | CC0 1.0 | 完整片段 |
| Wind | “winter ambience leaves, wind, crow, birds.wav” — lwdickens | [Freesound 263492](https://freesound.org/people/lwdickens/sounds/263492/) | CC0 1.0 | 完整片段 |
| Soft Piano | “Meditation Impromptu 01” — Kevin MacLeod | [Incompetech USUAN1100163](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100163&Search=Search) | CC BY 4.0 | 完整片段 |
| Ambient | “Deliberate Thought” — Kevin MacLeod | [Incompetech USUAN1100261](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100261&Search=Search) | CC BY 4.0 | 完整片段 |
| Deep Relaxation | “Relaxing Piano Music” — Kevin MacLeod | [Incompetech USUAN1500075](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500075&Search=Search) | CC BY 4.0 | 0:00–4:00 片段 |

另外 11 首原创程序化环境声（Thunderstorm、River、White Noise、Pink Noise、Brown Noise、Fan、Air Conditioner、Fireplace、Café、Train、Distant City）不含第三方录音，由 Still 以随机噪声与事件模型合成 180 秒无缝循环，以 CC0 1.0 发布。

以下 CC BY 4.0 署名必须随对应音频一起保留：

- “Meditation Impromptu 01” by Kevin MacLeod (incompetech.com)，CC BY 4.0，转码为 96 kbps MP3 并做响度归一化。
- “Deliberate Thought” by Kevin MacLeod (incompetech.com)，CC BY 4.0，转码为 96 kbps MP3 并做响度归一化。
- “Relaxing Piano Music” by Kevin MacLeod (incompetech.com)，CC BY 4.0，取 0:00–4:00 片段，转码为 96 kbps MP3 并做响度归一化。

完整的下载地址、测量时长与修改说明见 [`assets/audio/licenses.json`](assets/audio/licenses.json)；应用内每段内置声音的更多菜单也提供同样的来源与许可入口。

## 验证

```bash
npm run typecheck && npm run lint && npm test && npm run build:web
```

仓库包含 42 项测试，覆盖音频校验、备份解析与恢复裁剪、呼吸节奏、静心记录、日历查询与三套语言的键一致性。静态导出只能证明模块可编译；后台音频、锁屏控制、通知与文件提供器仍需要在真机上验证。

## License

[MIT](LICENSE)

**Still. A quiet space, anytime.**
