#!/bin/sh

echo "正在卸载 ZTE 风格双后台外观包..."

rm -rf /www/zte
rm -f /usr/libexec/rpcd/router.hub
rm -f /usr/share/rpcd/acl.d/luci-app-router-hub.json
rm -f /usr/share/luci/menu.d/luci-app-router-hub.json
rm -rf /www/luci-static/resources/view/router-hub

if [ -f /etc/sysupgrade.conf ]; then
	sed -i \
		-e '\#^/www/zte/index.html$#d' \
		-e '\#^/usr/libexec/rpcd/router.hub$#d' \
		-e '\#^/usr/share/rpcd/acl.d/luci-app-router-hub.json$#d' \
		-e '\#^/usr/share/luci/menu.d/luci-app-router-hub.json$#d' \
		-e '\#^/www/luci-static/resources/view/router-hub/index.js$#d' \
		/etc/sysupgrade.conf
fi

rm -rf /tmp/luci-indexcache /tmp/luci-modulecache
/etc/init.d/rpcd restart 2>/dev/null || true
/etc/init.d/uhttpd restart 2>/dev/null || true

echo "[OK] 已彻底卸载并恢复原生界面。"
