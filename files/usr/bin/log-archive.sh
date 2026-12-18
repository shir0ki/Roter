#!/bin/sh
# Hourly incremental log archiver for 2-day retention on ImmortalWrt/OpenWrt
ARCH_DIR="/etc/log_archive"
SYS_LOG="/tmp/sys.log"
SYS_OLD="/tmp/sys.log.old"
OFF_FILE="/tmp/.sys_log_arch_off"

mkdir -p "$ARCH_DIR" 2>/dev/null || exit 0
TODAY="$(date '+%Y%m%d')"
DEST="${ARCH_DIR}/sys-${TODAY}.log.gz"

if [ -f "$SYS_LOG" ]; then
	cur_size="$(wc -c < "$SYS_LOG" 2>/dev/null | tr -d ' ')"
	prev_off="$(cat "$OFF_FILE" 2>/dev/null | tr -d ' ')"
	case "$prev_off" in
		''|*[!0-9]*) prev_off=0 ;;
	esac
	case "$cur_size" in
		''|*[!0-9]*) cur_size=0 ;;
	esac

	if [ "$cur_size" -lt "$prev_off" ]; then
		# Rotated or rebooted: flush remaining tail of .old if applicable, then archive current file from 0
		if [ -f "$SYS_OLD" ]; then
			old_size="$(wc -c < "$SYS_OLD" 2>/dev/null | tr -d ' ')"
			if [ "${old_size:-0}" -gt "$prev_off" ]; then
				tail -c "+$((prev_off + 1))" "$SYS_OLD" | gzip -c >> "$DEST" 2>/dev/null || true
			fi
		fi
		prev_off=0
	fi

	if [ "$cur_size" -gt "$prev_off" ]; then
		tail -c "+$((prev_off + 1))" "$SYS_LOG" | gzip -c >> "$DEST" 2>/dev/null || true
		printf '%s\n' "$cur_size" > "$OFF_FILE"
	fi
else
	# Fallback if log_file is not active yet
	logread 2>/dev/null | gzip -c > "${ARCH_DIR}/sys-snap-${TODAY}.log.gz" 2>/dev/null || true
fi

# Keep 2 days (+ current day) and prune older archives
find "$ARCH_DIR" -maxdepth 1 -type f -name 'sys-*.log.gz' -mtime +2 -delete 2>/dev/null || true
