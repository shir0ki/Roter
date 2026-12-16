#!/bin/sh
# Campus network blackhole detector & auto-healer (curfew & portal aware)
LOG="/tmp/campus-watchdog.log"
STATE="/tmp/campus-watchdog.state"
COOLDOWN=300

log_msg() {
	local ts
	ts="$(date '+%Y-%m-%d %H:%M:%S')"
	echo "[$ts] $1" >> "$LOG"
	logger -t campus-watchdog "$1"
	if [ -f "$LOG" ] && [ "$(wc -l < "$LOG" 2>/dev/null || echo 0)" -gt 220 ]; then
		tail -n 200 "$LOG" > "${LOG}.tmp" && mv "${LOG}.tmp" "$LOG"
	fi
}

fails=0
last_reconn=0
curfew=0
[ -f "$STATE" ] && . "$STATE"
now="$(date +%s)"

if nft list chain inet UA3F PREROUTING >/dev/null 2>&1; then
	nft list chain inet UA3F PREROUTING | grep -q "80, 8080" || nft insert rule inet UA3F PREROUTING tcp dport != { 80, 8080, 49155 } counter return >/dev/null 2>&1
	nft list chain inet UA3F OUTPUT | grep -q "80, 8080" || nft insert rule inet UA3F OUTPUT tcp dport != { 80, 8080, 49155 } counter return >/dev/null 2>&1
fi

wan_json="$(ubus call network.interface.wan status 2>/dev/null || echo '')"
echo "$wan_json" | grep -q '"up": true' || exit 0

wan_ip="$(printf '%s\n' "$wan_json" | awk -F'"' '/"address":/ {print $4; exit}')"
wan_gw="$(printf '%s\n' "$wan_json" | awk -F'"' '/"nexthop":/ {print $4; exit}')"
wan_up="$(printf '%s\n' "$wan_json" | sed -n 's/.*"uptime":[[:space:]]*\([0-9][0-9]*\).*/\1/p' | head -n 1)"
[ -z "$wan_gw" ] && exit 0
[ "${wan_up:-0}" -lt 60 ] 2>/dev/null && exit 0

ping -c 1 -W 2 "$wan_gw" >/dev/null 2>&1 || exit 0

c204="$(curl -s -o /dev/null -w '%{http_code}' --max-time 4 http://connect.rom.miui.com/generate_204 2>/dev/null)"
if [ "$c204" = "204" ]; then
	if [ "$fails" -gt 0 ] || [ "$curfew" = "1" ]; then
		log_msg "OK: internet online (ip=$wan_ip uptime=${wan_up}s, woke_from_curfew=$curfew)"
	fi
	printf 'fails=0\nlast_reconn=%s\ncurfew=0\n' "$last_reconn" > "$STATE"
	exit 0
fi

# Portal redirect (302/200) means auth page or curfew notice, NOT a blackhole
if [ "$c204" = "302" ] || [ "$c204" = "200" ] || [ "$c204" = "301" ]; then
	if [ "$fails" -gt 0 ]; then
		log_msg "INFO: captive portal detected (http=$c204, ip=$wan_ip), skipping ifup wan"
	fi
	printf 'fails=0\nlast_reconn=%s\ncurfew=%s\n' "$last_reconn" "$curfew" > "$STATE"
	exit 0
fi

cbaidu="$(curl -s -o /dev/null -w '%{http_code}' --max-time 4 https://www.baidu.com 2>/dev/null)"
if [ "$cbaidu" = "200" ]; then
	if [ "$fails" -gt 0 ] || [ "$curfew" = "1" ]; then
		log_msg "OK: baidu=200 online (ip=$wan_ip uptime=${wan_up}s)"
	fi
	printf 'fails=0\nlast_reconn=%s\ncurfew=0\n' "$last_reconn" > "$STATE"
	exit 0
fi

# If already in curfew sleep mode, wait silently until campus restores network
if [ "$curfew" = "1" ]; then
	exit 0
fi

fails=$((fails + 1))
clients="$(wc -l < /tmp/dhcp.leases 2>/dev/null | tr -d ' ')"
log_msg "WARN: blackhole check failed ($fails/2) ip=$wan_ip gw=$wan_gw uptime=${wan_up}s miui=$c204 baidu=$cbaidu clients=$clients"

if [ "$fails" -ge 2 ]; then
	since=$((now - last_reconn))
	if [ "$since" -lt "$COOLDOWN" ]; then
		log_msg "SKIP: cooldown active (${since}s < ${COOLDOWN}s)"
		printf 'fails=%s\nlast_reconn=%s\ncurfew=0\n' "$fails" "$last_reconn" > "$STATE"
		exit 0
	fi
	log_msg "ACTION: confirmed drop on $wan_ip after ${wan_up}s, executing ifup wan..."
	ifup wan >/dev/null 2>&1
	sleep 5
	new_ip="$(ubus call network.interface.wan status 2>/dev/null | awk -F'"' '/"address":/ {print $4; exit}')"
	new_204="$(curl -s -o /dev/null -w '%{http_code}' --max-time 4 http://connect.rom.miui.com/generate_204 2>/dev/null)"
	if [ "$new_204" = "204" ]; then
		log_msg "RECOVERED: blackhole healed old_ip=$wan_ip -> new_ip=${new_ip:-none} miui=204"
		printf 'fails=0\nlast_reconn=%s\ncurfew=0\n' "$now" > "$STATE"
	elif [ "$new_204" = "302" ] || [ "$new_204" = "200" ] || [ "$new_204" = "301" ]; then
		log_msg "INFO: new_ip=${new_ip:-none} returned portal http=$new_204, waiting"
		printf 'fails=0\nlast_reconn=%s\ncurfew=0\n' "$now" > "$STATE"
	else
		log_msg "CURFEW: new_ip=${new_ip:-none} still offline (miui=$new_204), entering curfew sleep until network returns"
		printf 'fails=0\nlast_reconn=%s\ncurfew=1\n' "$now" > "$STATE"
	fi
else
	printf 'fails=%s\nlast_reconn=%s\ncurfew=0\n' "$fails" "$last_reconn" > "$STATE"
fi
