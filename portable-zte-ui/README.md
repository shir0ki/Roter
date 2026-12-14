# ZTE 风格 OpenWrt / ImmortalWrt 便携外观包 (`zte-wrt-ui`)

一套零外部依赖、零常驻后台内存、支持跨机型迁移的 **中兴 Wi-Fi 7 风格独立 Web 后台（`/zte/`）+ LuCI 快捷控制台**。

## 特性
- **双后台共存**：`http://<路由器IP>/zte/` 为独立全屏中兴风主力后台，`http://<路由器IP>/` 完整保留原生 LuCI / Vantage 高级后台。
- **跨机型自适应**：自动探测 `5g` / `2g` 无线设备（兼容 MTK `mtwifi` 与开源 `mac80211`）、物理网口、温度与风扇传感器。
- **零依赖、零断网安装**：纯静态 HTML/JS/SVG + OpenWrt 原生 `/ubus` + `rpcd` shell 接口，不额外装包、不重启网络。
- **升级自动保留**：`install.sh` 会自动将文件路径写入 `/etc/sysupgrade.conf`，刷机勾选保留配置即可自动保留整套外观。

## 任意 OpenWrt / ImmortalWrt 路由器一键迁移安装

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
