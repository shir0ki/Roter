#!/bin/sh
# Campus network blackhole detector & auto-healer (curfew, portal & conntrack-cleanup aware)
[ "$(uci -q get vantage.campus.enabled 2>/dev/null || echo 1)" = "0" ] && exit 0
LOCK="/tmp/campus-watchdog.lock"
if ! mkdir "$LOCK" 2>/dev/null; then
	exit 0
fi
trap 'rmdir "$LOCK" 2>/dev/null || true' EXIT INT TERM
LOG="/tmp/campus-watchdog.log"
PERSIST_LOG="/etc/log_archive/campus-watchdog.log"
STATE="/tmp/campus-watchdog.state"
COOLDOWN=300

if [ ! -f "$LOG" ] && [ -f "$PERSIST_LOG" ]; then
	mkdir -p /tmp 2>/dev/null || true
	tail -n 2000 "$PERSIST_LOG" > "$LOG" 2>/dev/null || true
fi

fmt_dur() {
	local s="${1:-0}"
	local h=$((s / 3600))
	local m=$(((s % 3600) / 60))
	local r=$((s % 60))
	if [ "$h" -gt 0 ]; then
		printf '%d小时%d分' "$h" "$m"
	elif [ "$m" -gt 0 ]; then
		printf '%d分%d秒' "$m" "$r"
	else
		printf '%d秒' "$r"
	fi
}

log_msg() {
	local ts
	ts="$(date '+%Y-%m-%d %H:%M:%S')"
	echo "[$ts] $1" >> "$LOG"
	logger -t campus-watchdog "$1"
	if [ -f "$LOG" ] && [ "$(wc -l < "$LOG" 2>/dev/null || echo 0)" -gt 2200 ]; then
		tail -n 2000 "$LOG" > "${LOG}.tmp" && mv "${LOG}.tmp" "$LOG"
	fi
	mkdir -p /etc/log_archive 2>/dev/null || true
	echo "[$ts] $1" >> "$PERSIST_LOG" 2>/dev/null || true
	if [ -f "$PERSIST_LOG" ] && [ "$(wc -l < "$PERSIST_LOG" 2>/dev/null || echo 0)" -gt 2200 ]; then
		tail -n 2000 "$PERSIST_LOG" > "${PERSIST_LOG}.tmp" && mv "${PERSIST_LOG}.tmp" "$PERSIST_LOG"
	fi
}

# Keep UA3F HTTP-only kernel bypass rule alive & safe OOM score (only 80/8080/8081/8888/49155 go through UA3F)
if pidof ua3f >/dev/null 2>&1; then
	for p in $(pidof ua3f 2>/dev/null); do
		[ -r "/proc/$p/oom_score_adj" ] && [ "$(cat "/proc/$p/oom_score_adj" 2>/dev/null)" -lt 0 ] 2>/dev/null && echo 300 > "/proc/$p/oom_score_adj" 2>/dev/null || true
	done
	UA3F_RULES="$(nft list table inet UA3F 2>/dev/null)"
	if [ -n "$UA3F_RULES" ]; then
		UA3F_PRE="$(printf '%s\n' "$UA3F_RULES" | awk '/chain PREROUTING/{f=1;next} /chain /{f=0} f')"
		UA3F_OUT="$(printf '%s\n' "$UA3F_RULES" | awk '/chain OUTPUT/{f=1;next} /chain /{f=0} f')"
		printf '%s' "$UA3F_PRE" | grep -q "0x50005732" || nft insert rule inet UA3F PREROUTING meta mark 0x50005732 counter return >/dev/null 2>&1
		printf '%s' "$UA3F_PRE" | grep -q "80, 8080, 8081" || nft insert rule inet UA3F PREROUTING tcp dport != { 80, 8080, 8081, 8888, 49155 } counter return >/dev/null 2>&1
		printf '%s' "$UA3F_OUT" | grep -q "80, 8080, 8081" || nft insert rule inet UA3F OUTPUT tcp dport != { 80, 8080, 8081, 8888, 49155 } counter return >/dev/null 2>&1
	fi
fi


fails=0
last_reconn=0
curfew=0
[ -f "$STATE" ] && . "$STATE"
now="$(date +%s)"

wan_json="$(ubus call network.interface.wan status 2>/dev/null || echo '')"
echo "$wan_json" | grep -q '"up": true' || exit 0

wan_ip="$(printf '%s\n' "$wan_json" | awk -F'"' '/"address":/ {print $4; exit}')"
wan_gw="$(printf '%s\n' "$wan_json" | awk -F'"' '/"nexthop":/ {print $4; exit}')"
wan_dev="$(printf '%s\n' "$wan_json" | awk -F'"' '/"l3_device":/ {print $4; exit}')"
[ -z "$wan_dev" ] && wan_dev="eth0"
wan_up="$(printf '%s\n' "$wan_json" | sed -n 's/.*"uptime":[[:space:]]*\([0-9][0-9]*\).*/\1/p' | head -n 1)"
[ -z "$wan_gw" ] && exit 0
[ "${wan_up:-0}" -lt 60 ] 2>/dev/null && exit 0

ping -c 1 -W 2 -I "$wan_dev" "$wan_gw" >/dev/null 2>&1 || exit 0

c204="$(curl -s -o /dev/null -w '%{http_code}' --interface "$wan_dev" --max-time 4 http://connect.rom.miui.com/generate_204 2>/dev/null)"
if [ "$c204" = "204" ]; then
	if [ "$fails" -gt 0 ] || [ "$curfew" = "1" ]; then
		log_msg "网络恢复：上网已恢复正常（IP=${wan_ip}，已在线 $(fmt_dur "$wan_up")，夜间恢复=${curfew}）"
	fi
	printf 'fails=0\nlast_reconn=%s\ncurfew=0\n' "$last_reconn" > "$STATE"
	exit 0
fi

if [ "$c204" = "302" ] || [ "$c204" = "200" ] || [ "$c204" = "301" ]; then
	if [ "$fails" -gt 0 ]; then
		log_msg "认证提示：检测到校园网认证页 (HTTP=${c204}，IP=${wan_ip})，跳过重连"
	fi
	printf 'fails=0\nlast_reconn=%s\ncurfew=%s\n' "$last_reconn" "$curfew" > "$STATE"
	exit 0
fi

cbaidu="$(curl -s -o /dev/null -w '%{http_code}' --interface "$wan_dev" --max-time 4 https://www.baidu.com 2>/dev/null)"
if [ "$cbaidu" = "200" ]; then
	if [ "$fails" -gt 0 ] || [ "$curfew" = "1" ]; then
		log_msg "网络恢复：百度可达 (HTTP=200，IP=${wan_ip}，已在线 $(fmt_dur "$wan_up"))"
	fi
	printf 'fails=0\nlast_reconn=%s\ncurfew=0\n' "$last_reconn" > "$STATE"
	exit 0
fi

if ping -c 1 -W 2 -I "$wan_dev" 223.5.5.5 >/dev/null 2>&1; then
	log_msg "DNS 疑似异常：域名探测失败（小米204=${c204:-000}，百度=${cbaidu:-000}），但外网 IP 223.5.5.5 可通，跳过重连"
	printf 'fails=0\nlast_reconn=%s\ncurfew=0\n' "$last_reconn" > "$STATE"
	exit 0
fi

if [ "$curfew" = "1" ]; then
	exit 0
fi

fails=$((fails + 1))
clients="$(wc -l < /tmp/dhcp.leases 2>/dev/null | tr -d ' ')"
log_msg "疑似断网 (${fails}/2)：网关 ${wan_gw} 可通但外网丢包（IP=${wan_ip}，已在线 $(fmt_dur "$wan_up")，小米204=${c204:-000}，百度=${cbaidu:-000}，在线租约=${clients}）"

if [ "$fails" -ge 2 ]; then
	since=$((now - last_reconn))
	if [ "$since" -lt "$COOLDOWN" ]; then
		log_msg "冷却跳过：距上次重连仅 ${since}秒 (< ${COOLDOWN}秒)，暂不重复重连"
		printf 'fails=%s\nlast_reconn=%s\ncurfew=0\n' "$fails" "$last_reconn" > "$STATE"
		exit 0
	fi
	log_msg "ACTION: 确认上游黑洞断网（旧 IP=${wan_ip}，持续在线 $(fmt_dur "$wan_up")），正在重连 WAN 并清理旧连接..."
	ifup wan >/dev/null 2>&1
	sleep 5
	if command -v conntrack >/dev/null 2>&1 && [ -n "$wan_ip" ]; then
		conntrack -D -q "$wan_ip" >/dev/null 2>&1 || true
		conntrack -D -s "$wan_ip" >/dev/null 2>&1 || true
	fi
	new_ip="$(ubus call network.interface.wan status 2>/dev/null | awk -F'"' '/"address":/ {print $4; exit}')"
	new_204="$(curl -s -o /dev/null -w '%{http_code}' --interface "$wan_dev" --max-time 4 http://connect.rom.miui.com/generate_204 2>/dev/null)"
	if [ "$new_204" = "204" ]; then
		log_msg "重连成功：IP ${wan_ip} -> ${new_ip:-未知}（已清理旧 NAT 残留，小米204=204）"
		printf 'fails=0\nlast_reconn=%s\ncurfew=0\n' "$now" > "$STATE"
	elif [ "$new_204" = "302" ] || [ "$new_204" = "200" ] || [ "$new_204" = "301" ]; then
		log_msg "认证提示：新 IP ${new_ip:-未知} 弹出认证页 (HTTP=${new_204})，等待认证放行"
		printf 'fails=0\nlast_reconn=%s\ncurfew=0\n' "$now" > "$STATE"
	else
		log_msg "夜间断网：新 IP ${new_ip:-未知} 仍无外网 (小米204=${new_204:-000})，进入静默等待直至恢复"
		printf 'fails=0\nlast_reconn=%s\ncurfew=1\n' "$now" > "$STATE"
	fi
else
	printf 'fails=%s\nlast_reconn=%s\ncurfew=0\n' "$fails" "$last_reconn" > "$STATE"
fi
