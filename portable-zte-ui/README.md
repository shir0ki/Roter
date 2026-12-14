# ZTE 巡天 BE5100 Pro+ 风格 OpenWrt / ImmortalWrt 外观包 (`zte-wrt-ui`)

一套零外部依赖、零常驻后台内存、支持跨机型迁移的 **仿最新款中兴巡天 BE5100 Pro+ 官方 Web 管理界面（`/zte/`）+ LuCI 快捷控制台**。

## 特性
- **高度还原 BE5100 Pro+ 界面**：采用中兴官方「顶部一级导航 + 首页五天线路由拓扑 & 物理网口面板 + 左侧二级菜单树 + 右侧表单区」布局与中兴蓝白视觉规范。
- **6 大模块 · 45 项完整菜单**：覆盖首页、终端管理、网络（宽带/双2.5G网口/LAN/IPv6/IPTV/MAC克隆/Wi-Fi 7 MLO/访客/定时/功率/WDS/Mesh/DoH）、应用（端口转发/DMZ/UPnP/DDNS/WOL/静态路由/HNAT/PassWall2/游戏加速/VPN）、安全（防火墙/防蹭网/IPv6防护/DoS/访问控制）、管理与诊断（设备内存/风扇温控/指示灯/定时重启/NTP/密码/Ping/服务/日志/升级备份）。
- **双后台共存**：`http://<路由器IP>/zte/` 为独立全屏中兴风主力后台，`http://<路由器IP>/` 完整保留原生 LuCI 高级后台。
- **本地预览模式**：浏览器直接打开 `root/www/zte/index.html?demo=1` 可无路由器离线预览界面效果；部署到路由器访问 `/zte/` 时自动走原生 `/ubus` 认证。
- **零依赖、升级自动保留**：纯静态 HTML/JS/SVG + OpenWrt 原生 `/ubus` + `rpcd` shell 接口，`install.sh` 自动写入 `/etc/sysupgrade.conf`。

## 任意 OpenWrt / ImmortalWrt 路由器一键安装

将 `zte-wrt-ui-portable.tar.gz` 传到目标路由器 `/tmp/` 后执行：

```sh
# 1. 在电脑端上传压缩包（将 192.168.8.1 替换为你的路由器 IP）
scp -O zte-wrt-ui-portable.tar.gz root@192.168.8.1:/tmp/

# 2. 登录路由器一键安装（零断网）
ssh root@192.168.8.1 "cd /tmp && tar -xzf zte-wrt-ui-portable.tar.gz && sh /tmp/zte-wrt-ui/install.sh && rm -rf /tmp/zte-wrt-ui /tmp/zte-wrt-ui-portable.tar.gz"
```

## 一键卸载
```sh
sh /tmp/zte-wrt-ui/uninstall.sh
```
