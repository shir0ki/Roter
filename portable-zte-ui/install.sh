#!/bin/sh
set -e

BASE_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="${BASE_DIR}/root"

echo "=========================================="
echo " 安装 ZTE 风格 OpenWrt 双后台外观包 (/zte/)"
echo "=========================================="

if [ ! -d "$ROOT_DIR" ]; then
	echo "[ERR] 未找到 root/ 目录，请在解压后的 zte-wrt-ui 目录内运行此脚本。"
	exit 1
fi

mkdir -p /www/zte \
         /usr/libexec/rpcd \
         /usr/share/rpcd/acl.d \
         /usr/share/luci/menu.d \
         /www/luci-static/resources/view/router-hub

cp -af "${ROOT_DIR}/." /

sed -i 's/\r$//' \
	/usr/libexec/rpcd/router.hub \
	/usr/share/rpcd/acl.d/luci-app-router-hub.json \
	/usr/share/luci/menu.d/luci-app-router-hub.json \
	/www/luci-static/resources/view/router-hub/index.js \
	/www/zte/index.html 2>/dev/null || true

chmod 0755 /usr/libexec/rpcd/router.hub

# 写入 /etc/sysupgrade.conf，确保后续保留配置升级固件时自动保留整套外观
SYSUP="/etc/sysupgrade.conf"
touch "$SYSUP"
for f in \
	/www/zte/index.html \
	/usr/libexec/rpcd/router.hub \
	/usr/share/rpcd/acl.d/luci-app-router-hub.json \
	/usr/share/luci/menu.d/luci-app-router-hub.json \
	/www/luci-static/resources/view/router-hub/index.js
do
	grep -qxF "$f" "$SYSUP" || echo "$f" >> "$SYSUP"
done

rm -rf /tmp/luci-indexcache /tmp/luci-modulecache
/etc/init.d/rpcd restart 2>/dev/null || true
/etc/init.d/uhttpd restart 2>/dev/null || true

LAN_IP="$(uci -q get network.lan.ipaddr || echo 192.168.1.1)"
echo ""
echo "[OK] 安装完成（全程零断网）！"
echo " - 中兴风格独立后台：http://${LAN_IP}/zte/"
echo " - 原生 LuCI 高级后台：http://${LAN_IP}/"
echo " - 已自动加入 /etc/sysupgrade.conf，保留配置升级固件不会丢失。"
