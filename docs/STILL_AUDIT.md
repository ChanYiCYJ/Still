# Still 架构审计

审计对象：`ChanYiCYJ/Still`（Expo SDK 58 / React Native 0.88 / Expo Router / Zustand）
审计日期：2026-12-14
审计方式：阅读源码与调用链、运行自动化检查、对照 README 与产品原则；未进行真机验证。

---

## 1. 当前架构总结

### 1.1 分层

```text
src/app/                 Expo Router 路由（首页 / 日历 / 设置 / 声音集 / 详情 / 介绍 / promo）
  _layout.tsx            SafeArea → AudioProvider → PlayerSessionProvider → Stack + Overlay
src/components/          通用 UI（导航、卡片、弹层、表单、背景）
src/features/
  audio/                 声音目录、单一 expo-audio 实例、导入与平台存储适配
  player/                静心会话、倒计时、全屏播放器、迷你播放器、呼吸光圈
  calendar/              记录生成、月视图查询、统计与目标
  backup/                JSON 备份、解析校验、恢复副作用编排
  breathing/             呼吸预设与相位计算
  background/            背景/封面映射
  onboarding/            首次进入引导与恢复入口
src/store/               Zustand + AsyncStorage（key: still-local-v1，version 8）
src/i18n/                en / zh-CN / zh-TW，运行时键一致性测试
src/hooks/               主题、视口、减少动态效果、hydration
src/constants/           颜色、字体、排版 token
```

### 1.2 关键数据流

```text
开始静心
  → PlayerSessionProvider.startSession
      建立 endsAt / remaining / MeditationRecorder，setSessionLoop(true)
  → AudioProvider.playTrack（唯一 expo-audio 播放器）
  → PlayerOverlay（全屏）
  → 最小化：viewMode=minimized，音频与倒计时继续
  → 暂停 / 音频失败：recorder.setActive(false)，剩余时间冻结
  → 停止 / 倒计时归零：recorder.finish() → addMeditationRecord → 日历
```

- 音频实例唯一，会话状态与会话计时集中在 `PlayerSessionProvider`，页面不持有音频。
- 静心记录只由 `MeditationRecorder` 生成，暂停时间不计入，不足 10 秒不落库。
- 持久化只保存数据（声音、喜欢、最近、记录、设置），不保存进行中的会话。
- 平台差异通过 `*.native.ts` / `*.web.ts` 适配：音频文件、IndexedDB、通知、备份读写。

### 1.3 跨平台实现差异

| 能力 | Android / iOS | Web |
| --- | --- | --- |
| 音频文件 | 复制到 `Paths.document/audio` | Blob 存入 IndexedDB `still-audio` |
| 后台播放 / 锁屏 | expo-audio config plugin + AudioMode | 浏览器标签页内播放，无锁屏控制 |
| 每日提醒 | expo-notifications，本地 20:00 | 不提供，设置项禁用 |
| 备份导出/导入 | File + Sharing + DocumentPicker | Blob 下载 + file input |
| 会话恢复 | 不自动恢复播放 | 不自动恢复播放 |

---

## 2. 功能实现状态

| 功能 | 状态 | 依据 |
| --- | --- | --- |
| 首页问候、每日主题、推荐、快捷开始 | 已完整实现 | `src/app/index.tsx` |
| 静心会话（倒计时、暂停、停止、自然结束） | 已实现（本次修复音频失败路径） | `PlayerSessionProvider.tsx`、`MeditationRecorder` |
| 全屏播放器、呼吸光圈、时间胶囊 | 已完整实现 | `PlayerOverlay.tsx`、`BreathHalo.tsx` |
| 迷你播放器与底部导航 | 已完整实现 | `MiniPlayer.tsx`、`BottomNavigation.tsx` |
| 声音目录、分类、搜索、喜欢、最近 | 已完整实现 | `catalog.ts`、`AudioLibrary.tsx`、`MusicPickerModal.tsx` |
| 个人音频导入（原生/Web） | 已完整实现 | `importAudio.native.ts`、`importAudio.web.ts` |
| 备份导出/恢复 | 已实现（本次补齐校验、音频可用性、通知同步、孤儿文件清理） | `backup.ts`、`restore.ts`、`backupIO.*` |
| 每日提醒 | 已实现（本次补齐启动对齐） | `notifications.ts` |
| 日历月视图、日详情、月度汇总 | 已完整实现 | `calendar.tsx`、`logic.ts` |
| 月度目标 | 原本固定值；本次实现为可配置 | `goals.ts`、`MonthlyRings.tsx`、设置页 |
| 自定义静心时长 | 原本缺失但 README 已承诺；本次补齐 1–180 分钟 | 设置页 `TextField` |
| 自定义呼吸节奏 | 不支持；README 曾承诺，本次修正文档 | `presets.ts` |
| 主题（系统/浅/深）、三语言 | 已完整实现 | `useTheme.ts`、`i18n/*` |
| 首次引导与引导内恢复 | 已完整实现（本次与设置页共用恢复逻辑） | `OnboardingFlow.tsx` |
| 账号、云同步、社交、广告、AI 推荐 | 未实现，且不应实现 | 产品定位 |
| 声音混音、周/年统计、引导式课程 | 未实现，见路线图 P2 | — |

### 2.1 “只有底层没有入口”的部分（审计前）

- `AudioProvider` 暴露 `next` / `previous` / `seekTo` / `setSleepTimer` / `sleepTimerSeconds` / `toggleLoop` / `setVolume`：UI 无任何入口。
- `useStillStore.clearLibrary`：无调用者。
- `MonthlyRings` 的 `resolveMonthlyGoals(overrides)`：支持传参，但唯一调用点不传，目标实际不可配置。

以上均在本次审计中删除或接入真实入口（详见第 3 节 P1-4、P1-1）。

---

## 3. 已确认的问题与处理

### P0-1 恢复备份后出现“看似正常但无法播放”的导入音频

- 文件：`src/features/backup/backup.ts`、`src/app/settings.tsx`、`src/features/onboarding/OnboardingFlow.tsx`、`src/features/audio/importAudio.native.ts`、`importAudio.web.ts`
- 场景：在设备 A 导出含个人音频的备份，在设备 B 恢复。JSON 只含元数据，`uri` 指向 A 的私有文件（或 A 浏览器的 IndexedDB），B 上不存在。
- 原行为：恢复后音频正常出现在“我的音乐”，点击播放才报错；跨设备恢复的用户会以为数据已恢复。
- 影响：用户信任受损；收藏/最近中残留不可用条目。
- 处理：新增 `isAudioAvailable(track)`（原生检查文件存在，Web 检查 IndexedDB blob），恢复时统一过滤；同时裁剪指向被移除音频的收藏与最近记录。历史静心记录保留（记录的是发生过的事实）。恢复完成后明确提示“有 N 段音频在本机找不到”。
- 未采用 Base64 内嵌音频：会让备份体积膨胀数十倍、触发内存与分享限制，且音频目录本身支持重新导入，收益不成比例。

### P0-2 音频没有真正播放时，静心计时仍然继续并写入记录

- 文件：`src/features/player/PlayerSessionProvider.tsx`、`src/features/audio/AudioProvider.tsx`
- 场景：恢复备份后播放缺失音频；或导入文件被系统清理；或解码失败。
- 原行为：`startSession` 先建立倒计时并激活记录器，`playTrack` 的失败只写入 `error`；用户仍可看到倒计时走完，最终写入一条“静音静心”记录。
- 影响：日历统计与用户真实体验不一致，属于数据完整性问题。
- 处理：`playTrack` 等待首次加载状态（最多 3 秒），成功才返回 `true`；会话在启动或继续失败时立即暂停倒计时并停止累计（`recorder.setActive(false)`），在播放器内显示原因；用户可重试或停止。失败时不足 10 秒不会生成记录。暂停/继续使用独立的暂停令牌，避免淡出尚未结束就被恢复时出现“计时在走、声音已停”。

### P0-3 恢复备份后通知偏好与系统实际状态不一致

- 文件：`src/app/settings.tsx`、`src/features/onboarding/OnboardingFlow.tsx`、`src/features/notifications.ts`、`src/app/_layout.tsx`
- 场景：
  1. 备份中 `notifications: true`，新设备恢复后数据库显示开启，但系统没有任何已排期通知。
  2. 本机原本已排期提醒，恢复的备份为 `false`，旧提醒仍在每天触发。
  3. 用户在系统设置中撤销通知权限后重新打开应用。
- 处理：
  - 恢复流程统一调用 `ensureDailyReminder(preferred)`：关闭时取消所有排期；开启但无权限时把偏好回写为 `false` 并提示；开启且无排期时在不再次弹权限的前提下补排期。
  - 应用 hydration 后也执行一次对齐，修正系统清理或权限变更造成的漂移。
- 未自动弹出权限请求：避免在恢复/启动时用系统弹窗打断用户，权限只在用户主动开启提醒时请求。

### P0-4 恢复与音频文件的生命周期

- 文件：`src/features/backup/restore.ts`、`src/features/audio/importAudio.native.ts`、`importAudio.web.ts`、`src/app/settings.tsx`
- 场景：恢复会替换 `importedTracks`，但备份不包含音频文件。最初实现会删除“旧列表中存在、恢复结果中不存在”的文件；复核发现这会把**备份之后新导入**的音频永久删除，而且备份里 uri 损坏、但本机文件仍有效的条目也会被误删。
- 处理：恢复流程不删除任何音频文件。未再被引用的文件保留在存储中，未来恢复包含它们的备份仍可播放；用户显式执行「清除个人数据」时，改用 `clearAudioStorage()` 清空原生音频目录 / IndexedDB 数据库（包括没有引用的孤儿文件），保证文件最终可被清理。

### P0-5 备份校验过松，坏数据可进入持久化状态

- 文件：`src/features/backup/backup.ts`
- 场景：
  - `importedTracks` 只校验 `id/title/origin/addedAt`，缺少 `duration/category/description` 也能通过。
  - `origin` 可为任意字符串，甚至把内置音频塞进“我的音乐”造成重复。
  - 记录允许负时长、`endedAt < startedAt`、非法日期（如 `2026-13-40`）。
  - `favorites` 不去重；同一记录/音频可重复出现。
- 影响：统计出现负数或 NaN、列表 key 冲突、日历标题格式异常。
- 处理：按 UI 实际依赖的字段校验并归一化；仅接受 `origin === 'local'` 的导入音频；记录校验真实本地日期、正时长、结束不早于开始；按 id 去重；设置中的 `volume`、`defaultMinutes` 做边界收敛；新增 `monthlyGoals` 校验。分类/描述等展示性字段损坏时使用默认值而不是丢弃条目，避免误删仍然可播放的文件。解析器不再依赖 i18n/Store 运行时，错误以 key 返回，便于纯逻辑测试。

### P1-1 月度目标不可配置

- 文件：`src/features/calendar/goals.ts`、`MonthlyRings.tsx`、`MonthlyStatsPanel.tsx`、设置页、`useStillStore.ts`
- 原行为：`resolveMonthlyGoals()` 永远返回默认 600 分钟 / 30 次 / 20 天，注释写着“未来设置页可传入”。
- 处理：目标写入 `settings.monthlyGoals`（持久化 + 备份校验 + v8 迁移）；设置页提供三组低干扰选项；日历圆环读取用户目标。未增加独立目标页面或复杂目标系统。

### P1-2 文档承诺了不存在的自定义时长

- 文件：`README.md`、`src/app/settings.tsx`
- 原文：“5 / 10 / 15 / 20 / 30 分钟或自定义”，实际只有 3–30 分钟预设。
- 处理：设置页新增 1–180 分钟整数输入（与预设 chip 双向同步，空值/越界不提交），README 改为与实际一致。

### P1-3 文档承诺了已移除的自定义呼吸节奏

- 文件：`README.md`、`src/features/breathing/presets.ts`、`useStillStore.ts`（v7 迁移）
- 事实：v7 迁移已把旧自定义节奏吸附到三套预设，UI 也只提供三套预设。
- 处理：修正 README 与配置表，不再宣称自定义。评估结论：三套预设足够覆盖静心场景，重加自定义会带来输入校验、持久化、备份与移动端键盘复杂度，收益不足（见路线图）。

### P1-4 无产品入口的音频 API 与队列逻辑

- 文件：`src/features/audio/AudioProvider.tsx`
- 原实现：内部维护 `queue`、`next`、`previous`，并暴露 `seekTo`、`setSleepTimer`、`sleepTimerSeconds`、`toggleLoop`、`setVolume`。UI 从未使用；会话本身有倒计时，Sleep Timer 与产品模型重复。
- 处理：删除队列、切歌、进度控制、睡眠定时器与未使用的设置写入 API，保留唯一真正需要的 `playTrack / togglePlayback / stop / setSessionLoop / clearError`。播放结束统一 `stop()`，行为与原先“队列耗尽”一致。
- 未新增任何播放器按钮。

### P1-5 静心进行中，声音选择器的预览会抢占当前音频

- 文件：`src/components/MusicPickerModal.tsx`
- 场景：会话最小化 → 首页打开声音选择器 → 点击预览。预览调用同一个 `playTrack`，音频换成另一段，但会话标题与倒计时仍指向原声音。
- 处理：存在会话时隐藏预览按钮（`useHasPlayerSession`），仍可进入详情或开始新会话；避免同一时刻出现两个“当前声音”。

### P2 仅分析、未开发的方向

见 `docs/STILL_ROADMAP.md`。结论摘要：多声音混音与引导式课程暂不建议；周/年统计与更多呼吸节奏可等待真实需求；播放队列/歌单不符合 Still 的“少即是多”。

---

## 4. 已知限制与未验证内容

1. **依赖版本漂移（既有问题）**：`npx expo-doctor` 17/18 通过。唯一失败项是 SDK 58 内多个包的 patch/minor 落后（`expo 58.0.26` vs 期望 `~58.1.3`、`expo-router 58.0.32` vs `~58.1.0`、`react-native 0.88.1` vs `0.88.2` 等）。本次未批量升级，避免在审计中引入与问题无关的运行时变更；建议单独执行 `npx expo install --fix` 并做完整回归与真机验证。缺失的 `expo-asset` peer dependency 已补装（expo-audio 要求，缺失可能导致正式构建崩溃）。
2. **音频中断未与计时联动**：耳机拔出、来电、其他应用抢占音频焦点时，expo-audio 会暂停底层播放，但当前没有可靠的中断事件映射到会话计时。实际表现取决于系统；未真机验证。路线图 P0 列入验证项。
   - 相关限制：文件存在但系统不支持其编码（例如 Safari 上的部分 ogg/opus 文件）时，错误可能异步出现。当前会在 `playTrack` 后等待最多 3 秒的加载/错误状态，超时按失败处理并暂停会话；播放开始之后才发生的错误仍不会自动暂停。
3. **中断会话不落盘**：页面刷新或应用被杀时，进行中的会话不会写入记录。这是有意的安全取舍——宁可不记录，也不产生无法核实的时长；代码中没有自动恢复播放。
4. **通知文案是排期时的语言快照**：切换语言后，已排期的提醒仍是旧语言，直到下次开关提醒。影响很小，未处理。
5. **Web 通知不可用**：设置项禁用，恢复的 `notifications: true` 会被回写为 `false`。
6. **无 React Native 组件测试框架**：仓库只有 `node:test` + `tsx`。本次没有引入 Jest/Testing Library；播放器与 UI 行为通过纯逻辑测试 + 类型检查 + Web 构建覆盖，交互路径需人工/真机验证。
7. **真机能力未验证**：后台播放、锁屏控制、通知权限与排期、DocumentPicker、Sharing、原生文件目录，本次均只做了代码审查与自动化检查，未在 Android/iOS 真机运行。
8. **未使用的翻译键仍存在**：例如已删除的睡眠定时器、切歌相关文案。它们不参与渲染，保留可避免一次跨三语言的批量改动；后续可单独清理。

---

## 5. 测试与验证

### 5.1 自动化检查（本次实际执行）

| 命令 | 结果 |
| --- | --- |
| `npm run typecheck` | 通过 |
| `npm run lint` | 通过 |
| `npm test` | 42 项全部通过 |
| `npm run build:web` | 通过（静态导出 8 条路由） |
| `npx expo-doctor` | 17/18 通过；剩余为既有依赖版本漂移 |

### 5.2 新增测试覆盖

- 备份：合法往返、非法 JSON、其他应用、缺版本、更高版本、空数据、只含设置的备份、缺失字段音频、非本地音频、重复 id、非法日期/负时长/倒序记录、收藏去重、最近排序与截断、设置边界收敛、月度目标回退、缺失音频裁剪、无主引用裁剪、导出时间非法、文件名。
- 日历：闰年、跨年月份查询、本地日界（23:59 / 00:01）、空月份。
- 原有：音频文件校验、呼吸相位与预设、静心记录暂停/去重/切换内容、三语言键一致性与日期格式。

### 5.3 仍需真机验证（明确未通过自动化证明）

- Android / iOS：后台播放、锁屏元数据与控制、音频焦点中断、通知权限拒绝/撤销、重启后的通知状态、DocumentPicker/Sharing/文件删除。
- Web：IndexedDB 清理与恢复、浏览器隐私模式下导入、刷新时的音频停止行为。
- 视觉/交互：自定义时长输入、月度目标 chips、恢复提示在窄屏与三种语言下的排版。

---

## 6. 结论

Still 的核心架构是健康的：单一音频实例、会话与音频分离、记录器集中生成记录、平台差异用文件扩展名隔离。本次审计没有进行大规模重构，而是集中在三个真正的风险源：

1. **备份恢复的数据完整性**（不可播放音频、幽灵数据、孤儿文件、通知漂移）。
2. **静心记录的真实性**（音频失败不再产生静音记录）。
3. **文档与实现的一致性**（自定义时长/呼吸、月度目标、无入口 API）。

后续最优先的三个投入方向见 `docs/STILL_ROADMAP.md` 结尾。
