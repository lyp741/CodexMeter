# CodexMeter

为 macOS 版 ChatGPT 中的 Codex 对话添加输入框上方的用量状态栏。此项目为非官方工具。

## 界面预览

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/preview-dark.png">
  <img src="./docs/preview-light.png" width="760" alt="输入框上方的 CodexMeter 状态栏显示平均速度 38.6 TPS、上下文占用 31.8%、输入输出量、缓存命中率 98% 和本轮耗时">
</picture>

状态栏由插件实际渲染，输入框和用量数据为示例。将鼠标悬停在状态栏上可查看各项指标的计算方式。

## 安装

适用于 Apple Silicon Mac。需要位于 `/Applications/ChatGPT.app` 的客户端、Xcode 命令行工具、Python 3 和 Homebrew Node.js 24（`/opt/homebrew/bin/node`）。脚本依赖客户端的页面结构和本地日志格式，更新客户端后可能需要适配。

**运行前请确认**，该工具会开启本机调试端口。同一设备上的其他进程可能通过它读取或控制应用。只在可信的单用户环境使用。

```sh
git clone https://github.com/lyp741/CodexMeter.git
cd CodexMeter
zsh install.sh
```

## 使用

从 Dock 正常打开官方 ChatGPT。安装后首次需等任务完成，按 ⌘Q 完全退出再打开。状态栏显示在本地 Codex 对话的输入框上方，分别跟踪各窗口当前页面的对话 ID。无法确定对话时隐藏，不回退到最近活跃的对话。

LaunchAgent 监听官方应用的启动。对于刚刚无参数启动且缺少调试端口的实例，会请求正常退出并携带参数重新打开一次。窗口可能短暂闪动。不会强制退出、改写 Dock 或修改官方应用。深链接启动和应用更新时可能没有状态栏。若要停用，运行 `launchctl bootout gui/$(id -u)/local.lyp.codexmeter`，移走 ~/Library/LaunchAgents/local.lyp.codexmeter.plist，再退出并重新打开 ChatGPT。

端口仅监听本机，其他本地进程可能通过调试接口访问应用。只在可信设备使用。退出应用后端口关闭。

TPS 为含工具等待时间和推理的本轮平均值，按用量事件更新。上下文为最近请求输入和输出之和。↑ 是最近输入，↓ 是本轮输出，缓存是最近输入命中率。

运行 `zsh install.sh` 重新安装。运行 `node test.mjs` 验证用量和模拟对话切换。运行 `zsh check-watch.sh` 以临时测试应用验证重启流程。
