#!/bin/sh
# Idempotent MTK mtwifi + Wi-Fi 7 MLO patch for upstream luci-app-vantage
# Fixes: (1) nl80211 dump 2-client truncation via single-MAC GET_STATION,
#        (2) Wi-Fi 7/6/5 generation + RSSI + bitrate, (3) MLO dual-MAC hostname matching.
set -e

F_UC="/usr/share/rpcd/ucode/luci.vantage"
F_OV="/www/luci-static/resources/view/vantage/overview.js"
F_MD="/www/luci-static/resources/vantage/model.js"

if [ ! -f "$F_UC" ] || [ ! -f "$F_OV" ] || [ ! -f "$F_MD" ]; then
	echo "[vantage-mtk-patch] Upstream luci-app-vantage not found, skipping."
	exit 0
fi

for f in "$F_UC" "$F_OV" "$F_MD"; do
	[ -f "${f}.orig" ] || cp -p "$f" "${f}.orig"
done

ucode -e '
import { readfile, writefile } from "fs";

// 1. luci.vantage ucode: mtk_assoclist via hostapd + single-MAC nl80211 GET_STATION
let f1 = "/usr/share/rpcd/ucode/luci.vantage";
let s1 = readfile(f1 + ".orig");
let t1 = "\tstations: {\n\t\targs: { device: \x27device\x27, macs: [ \x27mac\x27 ] },\n\t\tcall: function(request) {\n\t\t\treturn { stations: stations(request.args?.device, request.args?.macs) };\n\t\t}\n\t},";
let helper = `function mtk_rate_obj(br, bytes, pkts, retries, failed) {
	let b = (type(br) == "object") ? br : {};
	let mhz = b.width_320 ? 320 : b.width_160 ? 160 : b.width_80 ? 80 : b.width_40 ? 40 : 20;
	let eht = (b.eht_mcs != null), he = (b.he_mcs != null), vht = (b.vht_mcs != null), ht = (!eht && !he && !vht && b.mcs != null);
	let mcs = eht ? b.eht_mcs : he ? b.he_mcs : vht ? b.vht_mcs : ht ? b.mcs : 0;
	let nss = eht ? b.eht_nss : he ? b.he_nss : vht ? b.vht_nss : 1;
	let raw_r = b.bitrate32 ?? b.bitrate ?? 0;
	let o = { bytes: bytes ?? 0, packets: pkts ?? 0, rate: raw_r * 100, mhz: mhz, mcs: mcs ?? 0, nss: nss ?? 1, ht: ht, vht: vht, he: he, eht: eht };
	if (retries != null) o.retries = retries;
	if (failed != null) o.failed = failed;
	return o;
}

function mtk_assoclist(dev) {
	let out = [];
	if (!cfg80211_dev(dev)) return out;
	let ub = connect();
	let hc = ub ? ub.call("hostapd." + dev, "get_clients") : null;
	if (ub) ub.disconnect();
	let cl = (type(hc) == "object" && type(hc.clients) == "object") ? hc.clients : null;
	if (!cl) return out;
	let n = 0;
	for (let k, info in cl) {
		if (n >= MAX_STATIONS) break;
		let mac = norm_mac(k);
		if (!mac || info?.authorized === false) continue;
		n++;
		let res = nl80211.request(nl80211.const.NL80211_CMD_GET_STATION, 0, { dev, mac });
		let st = (type(res) == "object" && type(res.sta_info) == "object") ? res.sta_info : {};
		let rx_b = counter(st.rx_bytes64) ?? counter(st.rx_bytes) ?? info?.bytes?.rx ?? 0;
		let tx_b = counter(st.tx_bytes64) ?? counter(st.tx_bytes) ?? info?.bytes?.tx ?? 0;
		push(out, {
			mac: uc(mac),
			signal: (type(st.signal) == "int" && st.signal < 0) ? st.signal : 0,
			signal_avg: (type(st.signal_avg) == "int" && st.signal_avg < 0) ? st.signal_avg : 0,
			noise: 0,
			inactive: st.inactive_time ?? 0,
			connected_time: st.connected_time ?? 0,
			authorized: true,
			authenticated: true,
			wme: true,
			mfp: !!(info?.mfp),
			rx: mtk_rate_obj(st.rx_bitrate, rx_b, st.rx_packets ?? 0, null, null),
			tx: mtk_rate_obj(st.tx_bitrate, tx_b, st.tx_packets ?? 0, st.tx_retries ?? 0, st.tx_failed ?? 0)
		});
	}
	let mid_real = {};
	for (let e in out) {
		if ((e.signal < 0 || e.connected_time > 0 || (e.rx?.bytes || 0) > 0) && length(e.mac) == 17)
			mid_real[substr(e.mac, 3, 11)] = true;
	}
	out = filter(out, e => !(e.signal == 0 && e.connected_time == 0 && (e.rx?.bytes || 0) == 0 && (e.tx?.bytes || 0) == 0 && length(e.mac) == 17 && mid_real[substr(e.mac, 3, 11)]));
	return out;
}
`;
if (index(s1, t1) >= 0) {
	s1 = replace(s1, "function stations(dev, macs) {", helper + "\nfunction stations(dev, macs) {");
	let r1 = "\tstations: {\n\t\targs: { device: \x27device\x27, macs: [ \x27mac\x27 ] },\n\t\tcall: function(request) {\n\t\t\tlet m = request.args?.macs;\n\t\t\tif (type(m) != \x27array\x27 || length(m) == 0)\n\t\t\t\treturn { results: mtk_assoclist(request.args?.device), stations: {} };\n\t\t\treturn { stations: stations(request.args?.device, m) };\n\t\t}\n\t},";
	writefile(f1, replace(s1, t1, r1));
}

// 2. overview.js: use luci.vantage.stations(dev, []) with iwinfo fallback
let f2 = "/www/luci-static/resources/view/vantage/overview.js";
let s2 = readfile(f2 + ".orig");
let t2 = "var callAssoc=rpc.declare({object:\x27iwinfo\x27,method:\x27assoclist\x27,params:[\x27device\x27],reject:true,filter:listField(\x27results\x27)});";
let r2 = "var _callIwAssoc=rpc.declare({object:\x27iwinfo\x27,method:\x27assoclist\x27,params:[\x27device\x27],reject:true,filter:listField(\x27results\x27)});var _callMtkAssoc=rpc.declare({object:\x27luci.vantage\x27,method:\x27stations\x27,params:[\x27device\x27,\x27macs\x27],expect:{results:[]}});function callAssoc(dev){return _callMtkAssoc(dev,[]).then(function(r){var a=Array.isArray(r)?r:(r&&Array.isArray(r.results)?r.results:[]);return a.length?a:_callIwAssoc(dev);},function(){return _callIwAssoc(dev);});}";
if (index(s2, t2) >= 0) s2 = replace(s2, t2, r2);
let t2b = "var was=st.staPrev,sr=model.rates(was,staCounters,at);st.staPrev=sr.next;";
let r2b = "var was=st.staPrev,sr=model.rates(was,staCounters,at);local.forEach(function(c){var r=sr.rates[c.mac];if(!r)return;var phy=Math.max(((c.rx&&c.rx.rate)||0)*1000,((c.tx&&c.tx.rate)||0)*1000,300e6);if(r.rx>phy*1.5||r.tx>phy*1.5)delete sr.rates[c.mac];});st.staPrev=sr.next;";
if (index(s2, t2b) >= 0) s2 = replace(s2, t2b, r2b);
writefile(f2, s2);

// 3. model.js: MLO mid-4-byte MAC fallback for hostname/IP matching
let f3 = "/www/luci-static/resources/vantage/model.js";
let s3 = readfile(f3 + ".orig");
let t3 = "function hintOf(mac){return obj(hints[mac.toUpperCase()]||hints[mac]);}";
let r3 = "var _hintMid=Object.create(null);Object.keys(hints).forEach(function(k){if(k&&k.length===17)_hintMid[k.toUpperCase().slice(3,14)]=hints[k];});function hintOf(mac){var u=mac.toUpperCase();return obj(hints[u]||hints[mac]||(u.length===17?_hintMid[u.slice(3,14)]:null));}";
if (index(s3, t3) >= 0) writefile(f3, replace(s3, t3, r3));
'

rm -rf /tmp/luci-modulecache/*
/etc/init.d/rpcd restart
/etc/init.d/uhttpd reload 2>/dev/null || true
echo "[vantage-mtk-patch] Applied MTK Wi-Fi 7 & MLO patch cleanly."
