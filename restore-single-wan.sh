#!/bin/sh
# Roll back the dual-MAC / dual-LAN setup to the original single-WAN, single-LAN state.
# Removes: vwan0 (macvlan), wan2, br-lan2/lan2, zones lan2/wan2, ip rules (table 200),
#          9-net DHCP, 2nd SSID (vwan_MT7993_1_2), PassWall2 lan2_proxy, 95-vwan-guard, ARP sysctl.
# Keeps:   wan (eth0, MAC unchanged), br-lan (192.168.8.1), SSID "はちみつ" on 5G, campus nft rules.
# Usage:   sh /root/restore-single-wan.sh        (run on the router)
set -u

TS="$(date +%Y%m%d-%H%M%S)"
BK="/root/dualwan-backup-$TS"
mkdir -p "$BK"
cp -a /etc/config "$BK/config"
cp -a /etc/hotplug.d/iface/95-vwan-guard "$BK/" 2>/dev/null || true
cp -a /etc/sysctl.d/99-vwan-arp.conf "$BK/" 2>/dev/null || true
echo "[1/7] backup -> $BK"

del() { uci -q delete "$1" >/dev/null 2>&1 || true; }

echo "[2/7] network: remove wan2 / vwan0 / lan2 / policy rules"
for s in wan2 vwan0_dev br_lan2_dev lan2 vwan_lan2_in vwan_lan1_in vwan_xray_mark; do del "network.$s"; done
uci commit network

echo "[3/7] firewall: remove lan2 / wan2 zones, forwarding and rules"
for s in zone_lan2 zone_wan2 fwd_lan2_wan2 allow_dhcp_wan2 allow_ping_wan2; do del "firewall.$s"; done
uci commit firewall

echo "[4/7] dhcp: remove lan2 pool"
del dhcp.lan2
uci commit dhcp

echo "[5/7] wifi: drop 2nd SSID, restore original 2.4G (off) / 5G (WPA2/WPA3)"
del wireless.vwan_MT7993_1_2
uci -q set wireless.MT7993_1_1.disabled='1'
uci -q set wireless.MT7993_1_1.htmode='EHT40'
uci -q set wireless.default_MT7993_1_1.disabled='1'
uci -q set wireless.default_MT7993_1_2.encryption='sae-mixed'
del wireless.default_MT7993_1_2.ieee80211w
del wireless.default_MT7993_1_2.okc
uci commit wireless

echo "[6/7] passwall2: remove lan2_proxy ACL and Xray mark rule helpers"
del passwall2.lan2_proxy
uci commit passwall2

echo "[7/7] files: remove guard hook and ARP isolation sysctl"
rm -f /etc/hotplug.d/iface/95-vwan-guard /etc/sysctl.d/99-vwan-arp.conf
sysctl -w net.ipv4.conf.all.arp_ignore=0 net.ipv4.conf.all.arp_announce=0 >/dev/null 2>&1 || true

# Clean runtime leftovers (not touching eth0 / wan)
ip rule del pref 900 2>/dev/null || true
ip rule del pref 1000 2>/dev/null || true
ip rule del pref 10000 2>/dev/null || true
ip route flush table 200 2>/dev/null || true
nft delete rule inet UA3F PREROUTING handle "$(nft -a list chain inet UA3F PREROUTING 2>/dev/null | awk '/iifname "br-lan2"/{print $NF; exit}')" 2>/dev/null || true

/etc/init.d/network reload
sleep 5
wifi reload
/etc/init.d/firewall reload >/dev/null 2>&1
/etc/init.d/dnsmasq reload >/dev/null 2>&1
/etc/init.d/passwall2 restart >/dev/null 2>&1 &
sleep 10

echo "== result =="
ip -br addr | grep -E 'eth0|br-lan'
iwinfo 2>/dev/null | grep -E 'ESSID|Channel'
curl -s -o /dev/null -m 6 -w "WAN 204 check: %{http_code}\n" http://connect.rom.miui.com/generate_204
echo "Done. Backup kept at $BK (restore with: cp -a $BK/config/* /etc/config/ && reboot)"
