# GL-MT3600BE (Beryl 7) OpenWrt 固件自动构建仓库

本仓库用于通过 GitHub Actions 自动构建 **GL.iNet GL-MT3600BE（MT7987A + MT7993 Wi-Fi 7）** 固件，并预集成以下上游插件与自定义配置：

- **风扇温控插件**：[`xlucien/gl-mt3600be-fan-control`](https://github.com/xlucien/gl-mt3600be-fan-control)
- **拨动开关与复位键插件**：[`xlucien/gl-mt3600be-toggle-switch`](https://github.com/xlucien/gl-mt3600be-toggle-switch)
- **常用基础工具**：`zram-swap`、`dnsproxy`、`luci-app-passwall2`（仅预装空插件，不含个人节点或隐私配置）
- **Vantage Easy（校园网 / 科学上网极简控制台）**：`files/` 内置分区版界面、原生内核 L3 防检测（`90-campus-ttl.nft`：TTL 归一化 + SYN TS 重置 + 全未分片 IP ID 归零）、宵禁与 Portal 感知看门狗（`campus-watchdog.sh`，含 `UA3F` 仅接管 `80/8080/49155` 明文 HTTP 端口的内核直通保护）以及 MTK Wi-Fi 7/MLO 补丁（`vantage-mtk-patch.sh`）。
- **按设备流量监控（可选装）**：[`timsaya/openwrt-bandix`](https://github.com/timsaya/openwrt-bandix) + [`luci-app-bandix`](https://github.com/timsaya/luci-app-bandix)（Linux 6.12 原生支持 `tcx` eBPF，刷机后可从其 Release 安装 `aarch64_cortex-a53` `.apk` 包）。
- **开机预设**：时区 `Asia/Shanghai`（CST-8），默认后台管理 IP `192.168.8.1`

## 工作流说明

| 工作流文件 | 路线 | 无线驱动 | 触发方式 | 耗时 |
| --- | --- | --- | --- | --- |
| `.github/workflows/build.yml` | **主推：ImmortalWrt 25.12 闭源驱动** | MTK 闭源 Wi-Fi 7 SDK（`kmod-mt_wifi7` + HNAT + WARP） | 手动触发 + 每周一 04:00（北京时间）自动追更 | 约 1.5–2 小时 |
| `.github/workflows/build-official-openwrt.yml` | 备用：官方 OpenWrt 25.12 ImageBuilder | 开源 `mt76` | 仅手动触发 | 约 2–3 分钟 |

## 目录结构

```text
Roter/
├── .github/workflows/
│   ├── build.yml                       # 主推：MTK 闭源 Wi-Fi 7 驱动源码编译（含每周定时追更）
│   └── build-official-openwrt.yml      # 备用：官方 OpenWrt ImageBuilder 快速组装
├── files/etc/uci-defaults/
│   └── 99-zzz-custom-settings          # 首次开机预设（时区 + 192.168.8.1）
├── packages.txt                        # 附加软件包清单（一行一个，# 开头为注释）
└── .gitattributes                      # 强制 LF 换行，避免 OpenWrt 脚本出错
```

## 刷机与升级简明步骤

1. 在仓库 **Releases** 或 **Actions Artifacts** 下载 `*gl-mt3600be-squashfs-sysupgrade.bin`，并核对 `sha256sums`。
2. **首次从 GL.iNet 原厂固件刷入**：电脑网线接路由器 LAN 口，打开 `192.168.8.1` → **系统 → 升级 → 本地升级**，上传 `sysupgrade.bin` 并**取消勾选保留配置**。
3. 刷入重启后访问 `http://192.168.8.1`（`root` 默认无密码），及时设置管理密码并配置 Wi-Fi。
