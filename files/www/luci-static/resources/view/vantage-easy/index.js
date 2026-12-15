'use strict';
'require view';
'require rpc';
'require ui';

const callOverview = rpc.declare({ object: 'vantage.easy', method: 'overview', expect: {} });
const callHealth = rpc.declare({ object: 'vantage.easy', method: 'campus_health', expect: {} });
const callWanReconnect = rpc.declare({ object: 'vantage.easy', method: 'wan_reconnect', expect: {} });
const callScene = rpc.declare({ object: 'vantage.easy', method: 'apply_scene', params: ['scene'], expect: {} });
const callSetCampus = rpc.declare({
	object: 'vantage.easy', method: 'set_campus',
	params: ['ua3f_enabled', 'ua3f_mode', 'ua3f_ua', 'ua3f_bypass443', 'nft_ttl', 'nft_tcpts', 'nft_ipid'],
	expect: {}
});
const callSetWatchdog = rpc.declare({ object: 'vantage.easy', method: 'set_watchdog', params: ['enabled'], expect: {} });
const callSetNat = rpc.declare({ object: 'vantage.easy', method: 'set_nat', params: ['hnat_enabled', 'flow_sw', 'fullcone'], expect: {} });
const callSetMac = rpc.declare({ object: 'vantage.easy', method: 'set_mac_clone', params: ['wan_mac', 'wan_hostname', 'wan_sendcid'], expect: {} });
const callSetDp = rpc.declare({ object: 'vantage.easy', method: 'set_dnsproxy', params: ['enabled', 'upstream', 'bootstrap', 'filter_aaaa'], expect: {} });
const callTestDns = rpc.declare({ object: 'vantage.easy', method: 'test_dns', params: ['domain'], expect: {} });
const callSetPw2 = rpc.declare({ object: 'vantage.easy', method: 'set_passwall2', params: ['enabled', 'node'], expect: {} });
const callSetHosts = rpc.declare({ object: 'vantage.easy', method: 'set_hosts', params: ['action', 'name', 'ip', 'idx'], expect: {} });
const callSetWifi = rpc.declare({
	object: 'vantage.easy', method: 'set_wifi',
	params: ['w24_disabled', 'w24_ssid', 'w24_key', 'w5_disabled', 'w5_ssid', 'w5_key', 'w5_channel'],
	expect: {}
});
const callSetFan = rpc.declare({ object: 'vantage.easy', method: 'set_fan', params: ['preset', 'manual_speed', 'night_enabled'], expect: {} });
const callToggleLed = rpc.declare({ object: 'vantage.easy', method: 'toggle_led', params: ['enabled'], expect: {} });
const callSetUpnp = rpc.declare({ object: 'vantage.easy', method: 'set_upnp', params: ['enabled', 'clear'], expect: {} });
const callSetPf = rpc.declare({
	object: 'vantage.easy', method: 'set_portforward',
	params: ['action', 'idx', 'name', 'proto', 'src_dport', 'dest_ip', 'dest_port', 'enabled'],
	expect: {}
});
const callDiag = rpc.declare({ object: 'vantage.easy', method: 'diag', params: ['kind', 'target', 'filter'], expect: {} });
const callExportUci = rpc.declare({ object: 'vantage.easy', method: 'export_uci', expect: {} });

function ensureCss() {
	if (document.getElementById('ve-style-link')) return;
	const link = document.createElement('link');
	link.id = 've-style-link';
	link.rel = 'stylesheet';
	link.href = L.resource('vantage-easy/easy.css');
	document.head.appendChild(link);
}

function fmtUptime(sec) {
	const s = parseInt(sec, 10) || 0;
	if (s <= 0) return '离线';
	const d = Math.floor(s / 86400);
	const h = Math.floor((s % 86400) / 3600);
	const m = Math.floor((s % 3600) / 60);
	return (d > 0 ? d + '天' : '') + h + '小时' + m + '分';
}

function getHashTab() {
	const h = (window.location.hash || '').replace('#', '');
	return ['campus', 'dns', 'hardware', 'tools'].includes(h) ? h : 'campus';
}

function makePassField(val, placeholder) {
	const inp = E('input', { class: 've-inp', type: 'password', value: val || '', placeholder: placeholder || '' });
	const eye = E('button', {
		class: 'btn cbi-button',
		type: 'button',
		style: 'white-space:nowrap;',
		click: () => {
			const isPw = inp.type === 'password';
			inp.type = isPw ? 'text' : 'password';
			eye.textContent = isPw ? '隐藏' : '显示';
		}
	}, '显示');
	return { inp, wrap: E('div', { class: 've-pass-wrap' }, [inp, eye]) };
}

return view.extend({
	activeTab: 'campus',
	lastHealthText: '点击「一键体检」测试网关 Ping、127.0.0.1 DNS、MIUI 204（防认证页劫持）与百度 HTTPS。',

	load: function () {
		ensureCss();
		this.activeTab = getHashTab();
		return callOverview();
	},

	renderCampusTab: function (data, refresh) {
		const s = (data && data.summary) || {};
		const c = (data && data.campus) || {};
		const hnatOn = c.hnat_hook === 'enabled' || c.mtkhnat_enable === '1';

		const healthPre = E('pre', { class: 've-pre' }, this.lastHealthText);
		const healthBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				healthBtn.disabled = true;
				healthPre.textContent = '正在执行 4 项校园网连通性体检（最多 10 秒）...';
				return callHealth().then(r => {
					const ok204 = r && r.miui_code === '204';
					const txt = [
						'WAN IP: ' + (r.wan_ip || '--') + '  |  网关: ' + (r.gateway || '--'),
						'1) 网关 Ping: ' + (r.ping_ok ? '[通]' : '[不通]') + '  ' + ((r.ping_summary || '').replace(/\n/g, ' ')),
						'2) 本地 DNS (127.0.0.1): ' + (r.dns_ok ? '[正常]' : '[超时/失败]'),
						'3) MIUI 204 检测: HTTP ' + (r.miui_code || '000') + (ok204 ? ' [真联网]' : ' [未认证或被劫持!]'),
						'4) 百度 HTTPS: HTTP ' + (r.baidu_code || '000') + (r.baidu_code === '200' ? ' [正常]' : ' [异常]')
					].join('\n');
					this.lastHealthText = txt;
					healthPre.textContent = txt;
				}).finally(() => { healthBtn.disabled = false; });
			}
		}, '一键体检 (204/DNS/网关)');

		const reconnBtn = E('button', {
			class: 'btn cbi-button',
			click: () => {
				reconnBtn.disabled = true;
				return callWanReconnect().then(r => {
					ui.addNotification(null, E('p', (r && r.message) || '已执行 ifup wan'), 'info');
					setTimeout(() => refresh(), 3500);
				}).finally(() => { reconnBtn.disabled = false; });
			}
		}, '一键重连 WAN (换新 IP)');

		// Watchdog card controls
		const wdOn = c.wd_enabled === 1;
		const wdLogPre = E('pre', { class: 've-pre' }, '展开后点击按钮拉取 /tmp/campus-watchdog.log 最近 50 条记录。');
		const wdToggleBtn = E('button', {
			class: 'btn cbi-button ' + (wdOn ? '' : 'cbi-button-apply'),
			click: () => {
				wdToggleBtn.disabled = true;
				return callSetWatchdog(wdOn ? '0' : '1')
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已更新看门狗'), 'info'); return refresh(); })
					.finally(() => { wdToggleBtn.disabled = false; });
			}
		}, wdOn ? '暂停看门狗' : '开启看门狗');
		const wdLogBtn = E('button', {
			class: 'btn cbi-button',
			style: 'margin-top:8px;',
			click: () => {
				wdLogBtn.disabled = true;
				wdLogPre.textContent = '读取 /tmp/campus-watchdog.log 中...';
				return callDiag('watchdog_log', '', '').then(r => { wdLogPre.textContent = (r && r.output) || '(无记录)'; })
					.finally(() => { wdLogBtn.disabled = false; });
			}
		}, '刷新 /tmp/campus-watchdog.log');

		// UA3F (L7) + Native nftables L3 (90-campus-ttl.nft)
		const uaEn = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: c.ua3f_enabled === '1' ? 'selected' : null }, '开启 UA3F (HTTP UA 改写)'),
			E('option', { value: '0', selected: c.ua3f_enabled !== '1' ? 'selected' : null }, '关闭')
		]);
		const uaMode = E('select', { class: 've-sel' }, [
			E('option', { value: 'TPROXY', selected: c.ua3f_mode === 'TPROXY' ? 'selected' : null }, 'TPROXY'),
			E('option', { value: 'NFQUEUE', selected: c.ua3f_mode === 'NFQUEUE' ? 'selected' : null }, 'NFQUEUE'),
			E('option', { value: 'REDIRECT', selected: c.ua3f_mode === 'REDIRECT' ? 'selected' : null }, 'REDIRECT')
		]);
		const uaStr = E('input', { class: 've-inp', value: c.ua3f_ua || 'FFF' });
		const ua443 = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: c.ua3f_bypass443 === '1' ? 'selected' : null }, '放行 443 HTTPS（校园网推荐，仅改 HTTP 80）'),
			E('option', { value: '0', selected: c.ua3f_bypass443 !== '1' ? 'selected' : null }, '接管 443（易触发校园网风控）')
		]);

		const nftTtl = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: c.nft_ttl === 1 ? 'selected' : null }, 'TTL 双向 64: 开'),
			E('option', { value: '0', selected: c.nft_ttl !== 1 ? 'selected' : null }, 'TTL 双向 64: 关')
		]);
		const nftTs = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: c.nft_tcpts === 1 ? 'selected' : null }, '清 SYN TCP-TS: 开'),
			E('option', { value: '0', selected: c.nft_tcpts !== 1 ? 'selected' : null }, '清 SYN TCP-TS: 关')
		]);
		const nftId = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: c.nft_ipid === 1 ? 'selected' : null }, '归零 DF=1 IPID: 开'),
			E('option', { value: '0', selected: c.nft_ipid !== 1 ? 'selected' : null }, '归零 DF=1 IPID: 关')
		]);

		const uaErrPre = E('pre', { class: 've-pre' }, '展开后点击按钮拉取最近 20 条 UA3F 报错/关键日志。');
		const uaErrBtn = E('button', {
			class: 'btn cbi-button',
			style: 'margin-top:8px;',
			click: () => {
				uaErrBtn.disabled = true;
				uaErrPre.textContent = '拉取中...';
				return callDiag('ua3f_err', '', '').then(r => { uaErrPre.textContent = (r && r.output) || '(无记录)'; })
					.finally(() => { uaErrBtn.disabled = false; });
			}
		}, '刷新 UA3F 最近 20 条日志');

		// NAT / HNAT / WAN Disguise
		const hnatSel = E('select', { class: 've-sel' }, [
			E('option', { value: '0', selected: !hnatOn ? 'selected' : null }, '关闭 MTK HNAT（校园网推荐）'),
			E('option', { value: '1', selected: hnatOn ? 'selected' : null }, '开启 MTK HNAT 硬件加速')
		]);
		const swSel = E('select', { class: 've-sel' }, [
			E('option', { value: '0', selected: c.flow_sw !== '1' ? 'selected' : null }, '关闭软件分流'),
			E('option', { value: '1', selected: c.flow_sw === '1' ? 'selected' : null }, '开启软件分流')
		]);
		const fcSel = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: c.fullcone === '1' ? 'selected' : null }, '开启 FullCone NAT'),
			E('option', { value: '0', selected: c.fullcone !== '1' ? 'selected' : null }, '关闭')
		]);
		const wanMac = E('input', { class: 've-inp', value: c.wan_mac || '', placeholder: '例如 96:50:44:E4:3A:0C' });
		const wanHost = E('select', { class: 've-sel' }, [
			E('option', { value: '*', selected: c.wan_hostname === '*' ? 'selected' : null }, '隐藏设备名 (hostname=*)'),
			E('option', { value: 'OpenWrt', selected: c.wan_hostname !== '*' ? 'selected' : null }, '默认不隐藏')
		]);
		const wanCid = E('select', { class: 've-sel' }, [
			E('option', { value: '0', selected: c.wan_sendcid === '0' ? 'selected' : null }, '关闭 OpenWrt DUID 指纹 (sendclientid=0，推荐)'),
			E('option', { value: '1', selected: c.wan_sendcid !== '0' ? 'selected' : null }, '默认发送 DHCP ClientID')
		]);

		const saveCampusBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				saveCampusBtn.disabled = true;
				return callSetCampus(uaEn.value, uaMode.value, uaStr.value, ua443.value, nftTtl.value, nftTs.value, nftId.value)
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已保存'), 'info'); return refresh(); })
					.finally(() => { saveCampusBtn.disabled = false; });
			}
		}, '保存 UA3F & 内核 L3 规则');

		const saveNatBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				saveNatBtn.disabled = true;
				return callSetNat(hnatSel.value, swSel.value, fcSel.value)
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已保存'), 'info'); return refresh(); })
					.finally(() => { saveNatBtn.disabled = false; });
			}
		}, '保存 NAT 与 HNAT');

		const saveMacBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				saveMacBtn.disabled = true;
				return callSetMac(wanMac.value, wanHost.value, wanCid.value)
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已保存'), 'info'); setTimeout(() => refresh(), 2000); })
					.finally(() => { saveMacBtn.disabled = false; });
			}
		}, '保存 WAN 伪装 (ifup wan)');

		const wdBadgeCls = c.wd_mode === 'missing' ? '' : (wdOn ? 'ok' : 'warn');
		const wdBadgeTxt = c.wd_mode === 'missing' ? '未检测到看门狗' : (wdOn ? ('运行中 · ' + c.wd_mode) : '已暂停');

		return E('div', { class: 've-wrap' }, [
			E('div', { class: 've-grid' }, [
				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [
						E('div', {}, [
							E('div', { class: 've-title' }, '校园网一键急救'),
							E('div', { class: 've-sub' }, 'WAN: ' + (s.wan_ip || '--') + ' · 在线: ' + fmtUptime(s.wan_uptime))
						]),
						E('div', { class: 've-actions', style: 'margin-top:0;' }, [healthBtn, reconnBtn])
					]),
					healthPre
				]),

				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [
						E('div', {}, [
							E('div', { class: 've-title' }, '黑洞看门狗 (Campus Watchdog)'),
							E('div', { class: 've-sub' }, '检测断网黑洞自动重连换 IP · 日志 /tmp/campus-watchdog.log')
						]),
						E('span', { class: 've-badge ' + wdBadgeCls }, wdBadgeTxt)
					]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '累计重连/黑洞'), E('div', { class: 've-mono' }, String(c.wd_reconn_cnt || 0) + ' 次')]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '最近一次记录'), E('div', { class: 've-mono', style: 'word-break:break-all;' }, c.wd_last_event || '暂无黑洞记录')]),
					E('div', { class: 've-actions', style: 'margin-top:6px;' }, [wdToggleBtn]),
					E('details', { class: 've-details' }, [
						E('summary', {}, '查看 /tmp/campus-watchdog.log'),
						wdLogBtn,
						wdLogPre
					])
				])
			]),

			E('div', { class: 've-grid' }, [
				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [
						E('div', { class: 've-title' }, 'UA3F (L7) & nftables 内核 L3 防检测'),
						E('span', { class: 've-badge ' + (c.ua3f_running === 1 ? 'ok' : 'warn') }, c.ua3f_running === 1 ? 'UA3F 运行中' : '未运行')
					]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'UA3F 开关'), uaEn]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '放行 443 HTTPS'), ua443]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '模式 / UA 字符串'), E('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:6px;' }, [uaMode, uaStr])]),
					E('div', { class: 've-row' }, [
						E('div', { class: 've-lbl' }, '内核 L3 规则'),
						E('div', { style: 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;' }, [nftTtl, nftTs, nftId])
					]),
					E('div', { class: 've-kpi-row' }, [
						E('div', { class: 've-kpi' }, [
							E('div', { class: 've-kpi-lbl' }, 'TTL 双向 64 命中'),
							E('div', { class: 've-kpi-val' }, '入 ' + (c.ttl_in_pkts || '0') + ' / 出 ' + (c.ttl_out_pkts || '0'))
						]),
						E('div', { class: 've-kpi' }, [
							E('div', { class: 've-kpi-lbl' }, '清 SYN TCP-TS 命中'),
							E('div', { class: 've-kpi-val' }, (c.tcpts_pkts || '0') + ' 包')
						]),
						E('div', { class: 've-kpi' }, [
							E('div', { class: 've-kpi-lbl' }, '归零 DF=1 IPID 命中'),
							E('div', { class: 've-kpi-val' }, (c.ipid_pkts || '0') + ' 包')
						])
					]),
					E('div', { class: 've-sub' }, '直接读写 /etc/nftables.d/90-campus-ttl.nft（跳过 UA3F 内置 L3，避免缺 kmod-nft-queue 崩溃）。'),
					E('div', { class: 've-actions' }, [saveCampusBtn]),
					E('details', { class: 've-details' }, [
						E('summary', {}, '查看 UA3F 最近 20 条报错/运行日志'),
						uaErrBtn,
						uaErrPre
					])
				]),

				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [
						E('div', { class: 've-title' }, 'MTK HNAT / FullCone & WAN 伪装'),
						E('span', { class: 've-badge ' + (hnatOn ? 'warn' : 'ok') }, 'hook: ' + (c.hnat_hook || 'unknown'))
					]),
					E('div', { class: 've-warn-box' }, '校园网开启 MTK HNAT 可能导致 1–2 分钟断网检测；保存会同步持久化 mtkhnat.global.enable。'),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'MTK HNAT'), hnatSel]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '软件分流'), swSel]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'FullCone NAT'), fcSel]),
					E('div', { class: 've-actions', style: 'margin-bottom:14px;' }, [saveNatBtn]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'WAN MAC 克隆'), wanMac]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'DHCP Hostname'), wanHost]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'DHCP ClientID'), wanCid]),
					E('div', { class: 've-actions' }, [saveMacBtn])
				])
			])
		]);
	},

	renderDnsTab: function (data, refresh) {
		const d = (data && data.dns) || {};
		const nodes = Array.isArray(d.pw_nodes) ? d.pw_nodes : [];
		const hosts = Array.isArray(d.hosts) ? d.hosts : [];

		const dpEn = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: d.dp_enabled === '1' ? 'selected' : null }, '开启 Dnsproxy (#5453) + Dnsmasq（自动暂停 PassWall2）'),
			E('option', { value: '0', selected: d.dp_enabled !== '1' ? 'selected' : null }, '关闭（恢复默认 / 交由 PassWall2）')
		]);
		const dpUp = E('input', { class: 've-inp', value: d.dp_upstream || 'https://1.1.1.1/dns-query' });
		const dpBoot = E('input', { class: 've-inp', value: d.dp_bootstrap || '223.5.5.5:53', placeholder: '多个用空格分隔，如 223.5.5.5:53 119.29.29.29:53' });
		const dpAaaa = E('select', { class: 've-sel' }, [
			E('option', { value: '0', selected: d.filter_aaaa !== '1' ? 'selected' : null }, '关闭 AAAA 过滤'),
			E('option', { value: '1', selected: d.filter_aaaa === '1' ? 'selected' : null }, '开启 AAAA 过滤')
		]);
		const testDom = E('input', { class: 've-inp', value: 'www.baidu.com' });
		const testOut = E('pre', { class: 've-pre' }, '点击「一键 DNS 测速」验证本地 127.0.0.1 解析耗时与结果。');

		const pwEn = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: d.pw_enabled === '1' ? 'selected' : null }, '开启 PassWall2（自动停用独立 Dnsproxy）'),
			E('option', { value: '0', selected: d.pw_enabled !== '1' ? 'selected' : null }, '暂停 PassWall2')
		]);
		const nodeOpts = [E('option', { value: 'nil', selected: d.pw_node === 'nil' ? 'selected' : null }, '-- 不选择节点 --')];
		nodes.forEach(n => nodeOpts.push(E('option', { value: n.id, selected: d.pw_node === n.id ? 'selected' : null }, n.remarks || n.id)));
		const pwNode = E('select', { class: 've-sel' }, nodeOpts);

		const hName = E('input', { class: 've-inp', placeholder: '域名，如 nas.home' });
		const hIp = E('input', { class: 've-inp', placeholder: 'IP，如 192.168.8.10' });

		const saveDpBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				saveDpBtn.disabled = true;
				return callSetDp(dpEn.value, dpUp.value, dpBoot.value, dpAaaa.value)
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已保存'), 'info'); return refresh(); })
					.finally(() => { saveDpBtn.disabled = false; });
			}
		}, '保存 Dnsproxy 联动');

		const testBtn = E('button', {
			class: 'btn cbi-button',
			click: () => {
				testBtn.disabled = true;
				testOut.textContent = '测速中...';
				return callTestDns(testDom.value).then(r => {
					testOut.textContent = ((r && r.ok) ? '[解析成功] ' : '[解析失败/超时] ') + '耗时: ' + (r && r.ms !== undefined ? r.ms : '--') + ' ms\n' + ((r && r.output) || '(无输出)');
				}).finally(() => { testBtn.disabled = false; });
			}
		}, '一键 DNS 测速');

		const savePwBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				savePwBtn.disabled = true;
				return callSetPw2(pwEn.value, pwNode.value)
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已保存'), 'info'); return refresh(); })
					.finally(() => { savePwBtn.disabled = false; });
			}
		}, '应用 PassWall2 切换');

		const addHostBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				if (!hName.value.trim() || !hIp.value.trim()) return;
				addHostBtn.disabled = true;
				return callSetHosts('add', hName.value.trim(), hIp.value.trim(), '0')
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已添加'), 'info'); return refresh(); })
					.finally(() => { addHostBtn.disabled = false; });
			}
		}, '添加');

		const hostRows = hosts.length ? hosts.map(h => E('div', { class: 've-list-row' }, [
			E('span', { class: 've-mono' }, h.name + '  →  ' + h.ip),
			E('button', { class: 'btn cbi-button', click: () => callSetHosts('del', '', '', String(h.idx)).then(() => refresh()) }, '删除')
		])) : [E('div', { class: 've-sub' }, '暂无自定义 Hosts 记录')];

		return E('div', { class: 've-grid' }, [
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', { class: 've-title' }, 'Dnsproxy + Dnsmasq 一键联动'),
					E('span', { class: 've-badge ' + (d.dp_running === 1 ? 'ok' : '') }, d.dp_running === 1 ? 'dnsproxy 运行中' : '已停用')
				]),
				E('div', { class: 've-warn-box' }, '与 PassWall2 严格二选一互斥（当前 dnsmasq noresolv=' + (d.noresolv || '0') + '）。'),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '联动开关'), dpEn]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'DoH 上游'), dpUp]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'Bootstrap'), dpBoot]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'AAAA 过滤'), dpAaaa]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '测速域名'), testDom]),
				E('div', { class: 've-actions' }, [saveDpBtn, testBtn]),
				testOut
			]),

			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', { class: 've-title' }, 'PassWall2 快捷切换'),
					E('span', { class: 've-badge ' + (d.pw_enabled === '1' ? 'ok' : '') }, d.pw_enabled === '1' ? '运行中' : '已暂停')
				]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'PassWall2 开关'), pwEn]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '已有节点选择'), pwNode]),
				E('div', { class: 've-actions', style: 'margin-bottom:18px;' }, [savePwBtn]),

				E('div', { class: 've-head' }, [E('div', { class: 've-title' }, '自定义 Hosts (Dnsmasq)')]),
				E('div', { style: 'display:grid;grid-template-columns:1fr 1fr auto;gap:6px;margin-bottom:10px;' }, [hName, hIp, addHostBtn]),
				E('div', {}, hostRows)
			])
		]);
	},

	renderHardwareTab: function (data, refresh) {
		const d = (data && data.daily) || {};
		const is24On = d.w24_disabled !== '1';

		const w24Ssid = E('input', { class: 've-inp', value: d.w24_ssid || '', placeholder: '2.4G SSID' });
		const w24KeyF = makePassField(d.w24_key, '2.4G 密码');
		const w5Dis = E('select', { class: 've-sel' }, [
			E('option', { value: '0', selected: d.w5_disabled !== '1' ? 'selected' : null }, '5G 开启'),
			E('option', { value: '1', selected: d.w5_disabled === '1' ? 'selected' : null }, '5G 关闭')
		]);
		const w5Ssid = E('input', { class: 've-inp', value: d.w5_ssid || '', placeholder: '5G SSID' });
		const w5KeyF = makePassField(d.w5_key, '5G 密码');
		const w5Ch = E('input', { class: 've-inp', value: d.w5_channel || 'auto', placeholder: 'auto / 36 / 44 / 149' });

		const quick24Btn = E('button', {
			class: 'btn cbi-button ' + (is24On ? '' : 'cbi-button-apply'),
			click: () => {
				quick24Btn.disabled = true;
				const nextDis = is24On ? '1' : '0';
				return callSetWifi(nextDis, w24Ssid.value, w24KeyF.inp.value, w5Dis.value, w5Ssid.value, w5KeyF.inp.value, w5Ch.value)
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已切换 2.4G'), 'info'); return refresh(); })
					.finally(() => { quick24Btn.disabled = false; });
			}
		}, is24On ? '点击关闭 2.4G' : '一键开启 2.4G（配智能家居）');

		const saveWifiBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				saveWifiBtn.disabled = true;
				return callSetWifi(d.w24_disabled || '0', w24Ssid.value, w24KeyF.inp.value, w5Dis.value, w5Ssid.value, w5KeyF.inp.value, w5Ch.value)
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已保存'), 'info'); return refresh(); })
					.finally(() => { saveWifiBtn.disabled = false; });
			}
		}, '保存并重载 Wi-Fi');

		const fanPreset = E('select', { class: 've-sel' }, [
			E('option', { value: 'auto', selected: d.fan_preset === 'auto' ? 'selected' : null }, '自动均衡 (55/65/75°C · PWM 51/128/204)'),
			E('option', { value: 'silent', selected: d.fan_preset === 'silent' ? 'selected' : null }, '静音优先 (62/72/82°C · PWM 45/102/178)'),
			E('option', { value: 'full', selected: d.fan_preset === 'full' ? 'selected' : null }, '满速强冷 (PWM 255)'),
			E('option', { value: 'manual', selected: d.fan_preset === 'manual' ? 'selected' : null }, '手动固定 PWM')
		]);
		const fanManual = E('input', { class: 've-inp', value: d.fan_manual_speed || '128', placeholder: '0-255' });
		const fanNight = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: d.fan_night === '1' ? 'selected' : null }, '夜间静音开启'),
			E('option', { value: '0', selected: d.fan_night !== '1' ? 'selected' : null }, '关闭')
		]);

		const saveFanBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				saveFanBtn.disabled = true;
				return callSetFan(fanPreset.value, fanManual.value, fanNight.value)
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已保存'), 'info'); return refresh(); })
					.finally(() => { saveFanBtn.disabled = false; });
			}
		}, '保存风扇策略');

		const ledBtn = E('button', {
			class: 'btn cbi-button',
			click: () => {
				ledBtn.disabled = true;
				return callToggleLed(d.led_on === 1 ? '0' : '1')
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已切换'), 'info'); return refresh(); })
					.finally(() => { ledBtn.disabled = false; });
			}
		}, d.led_on === 1 ? '熄灭指示灯 (宿舍关灯)' : '点亮指示灯 (blue:status)');

		return E('div', { class: 've-grid' }, [
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [E('div', { class: 've-title' }, 'MTWiFi 速配 (MT7993)')]),
				E('div', { class: 've-big-toggle' }, [
					E('div', {}, [
						E('strong', {}, '2.4G Wi-Fi（智能家居开关）'),
						E('div', { class: 've-sub' }, is24On ? '当前已开启 · ' + (d.w24_ssid || '') : '当前已关闭（省干扰）')
					]),
					quick24Btn
				]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '2.4G SSID'), w24Ssid]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '2.4G 密码'), w24KeyF.wrap]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '5G 开关'), w5Dis]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '5G SSID'), w5Ssid]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '5G 密码'), w5KeyF.wrap]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '5G 信道'), w5Ch]),
				E('div', { class: 've-actions' }, [saveWifiBtn])
			]),

			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', { class: 've-title' }, '真·风扇温控 (hwmon3) & 指示灯'),
					E('span', { class: 've-badge ok' }, (d.temp_c || '--') + '°C · ' + (d.fan_rpm || '0') + ' RPM · PWM ' + (d.fan_pwm || '0'))
				]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '风扇档位'), fanPreset]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '手动 PWM (0-255)'), fanManual]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '夜间静音'), fanNight]),
				E('div', { class: 've-actions' }, [saveFanBtn, ledBtn])
			])
		]);
	},

	renderToolsTab: function (data, refresh) {
		const d = (data && data.daily) || {};
		const pfs = Array.isArray(d.portforwards) ? d.portforwards : [];

		const pfName = E('input', { class: 've-inp', placeholder: '名称' });
		const pfExt = E('input', { class: 've-inp', placeholder: '端口' });
		const pfIp = E('input', { class: 've-inp', placeholder: '内网 IP' });
		const upnpSel = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: d.upnp_enabled === '1' ? 'selected' : null }, 'UPnP 开启'),
			E('option', { value: '0', selected: d.upnp_enabled !== '1' ? 'selected' : null }, 'UPnP 关闭')
		]);

		const pfRows = pfs.length ? pfs.map(pf => E('div', { class: 've-list-row' }, [
			E('span', { class: 've-mono' }, pf.name + ' · :' + pf.src_dport + ' → ' + pf.dest_ip + ':' + pf.dest_port),
			E('div', { style: 'display:flex;gap:6px;' }, [
				E('button', {
					class: 'btn cbi-button',
					click: () => callSetPf('toggle', String(pf.idx), '', '', '', '', '', pf.enabled === '0' ? '1' : '0').then(() => refresh())
				}, pf.enabled === '0' ? '启用' : '停用'),
				E('button', {
					class: 'btn cbi-button',
					click: () => callSetPf('del', String(pf.idx), '', '', '', '', '', '0').then(() => refresh())
				}, '删')
			])
		])) : [E('div', { class: 've-sub' }, '暂无端口转发规则')];

		const diagTarget = E('input', { class: 've-inp', value: '223.5.5.5' });
		const logFilter = E('input', { class: 've-inp', value: '', placeholder: '过滤词：passwall2 / dnsproxy / ua3f' });
		const diagOut = E('pre', { class: 've-pre' }, '默认诊断目标 223.5.5.5（免代理不卡超时）。');
		const diagBtns = [];
		const runDiag = (kind) => {
			diagBtns.forEach(b => { b.disabled = true; });
			diagOut.textContent = '执行 ' + kind + ' 中（最多 12 秒）...';
			return callDiag(kind, diagTarget.value, logFilter.value).then(r => {
				diagOut.textContent = (r && r.output) || '(无输出)';
			}).finally(() => { diagBtns.forEach(b => { b.disabled = false; }); });
		};
		const mkDiagBtn = (lbl, kind) => {
			const b = E('button', { class: 'btn cbi-button', click: () => runDiag(kind) }, lbl);
			diagBtns.push(b);
			return b;
		};

		const exportBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				exportBtn.disabled = true;
				return callExportUci().then(r => {
					const content = (r && r.content) || '';
					const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
					const url = URL.createObjectURL(blob);
					const a = document.createElement('a');
					const dt = new Date().toISOString().slice(0, 10).replace(/-/g, '');
					a.href = url;
					a.download = 'gl-mt3600be-uci-backup-' + dt + '.txt';
					document.body.appendChild(a);
					a.click();
					a.remove();
					setTimeout(() => URL.revokeObjectURL(url), 1000);
					ui.addNotification(null, E('p', '已导出 6 份关键 UCI 配置备份文件'), 'info');
				}).finally(() => { exportBtn.disabled = false; });
			}
		}, '一键导出关键 UCI 配置备份 (.txt)');

		return E('div', { class: 've-grid' }, [
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [E('div', { class: 've-title' }, '端口转发 & UPnP & 配置备份')]),
				E('div', { style: 'display:grid;grid-template-columns:1fr 84px 1fr auto;gap:6px;margin-bottom:10px;' }, [
					pfName, pfExt, pfIp,
					E('button', {
						class: 'btn cbi-button cbi-button-apply',
						click: () => {
							if (!pfExt.value.trim() || !pfIp.value.trim()) return;
							return callSetPf('add', '0', pfName.value.trim() || 'Forward', 'tcp udp', pfExt.value.trim(), pfIp.value.trim(), pfExt.value.trim(), '1').then(() => refresh());
						}
					}, '新增')
				]),
				E('div', { style: 'margin-bottom:12px;' }, pfRows),
				E('div', { style: 'display:flex;gap:8px;align-items:center;margin-bottom:14px;' }, [
					upnpSel,
					E('button', { class: 'btn cbi-button', click: () => callSetUpnp(upnpSel.value, '0').then(() => refresh()) }, '应用 UPnP'),
					E('button', { class: 'btn cbi-button', click: () => callSetUpnp(upnpSel.value, '1').then(() => refresh()) }, '清空映射')
				]),
				E('div', { class: 've-sub', style: 'margin-bottom:8px;' }, '导出 network / firewall / dhcp / dnsproxy / ua3f / fancontrol 完整配置文本：'),
				exportBtn
			]),

			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [E('div', { class: 've-title' }, '免 SSH 诊断（Ping / DNS / 日志）')]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '目标'), diagTarget]),
				E('div', { class: 've-row' }, [
					E('div', { class: 've-lbl' }, '速填'),
					E('div', { style: 'display:flex;gap:6px;' }, [
						E('button', { class: 'btn cbi-button', click: () => { diagTarget.value = '223.5.5.5'; } }, '223.5.5.5'),
						E('button', { class: 'btn cbi-button', click: () => { diagTarget.value = 'connect.rom.miui.com'; } }, 'MIUI 连通检测')
					])
				]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '日志过滤'), logFilter]),
				E('div', { class: 've-actions' }, [
					mkDiagBtn('Ping', 'ping'),
					mkDiagBtn('DNS 解析', 'dns'),
					mkDiagBtn('系统日志', 'log')
				]),
				diagOut
			])
		]);
	},

	buildContent: function (data, container) {
		const s = (data && data.summary) || {};
		const c = (data && data.campus) || {};
		const dn = (data && data.dns) || {};
		const dl = (data && data.daily) || {};
		const refresh = () => callOverview().then(fresh => this.buildContent(fresh, container));

		const runScene = (sceneKey, btn) => {
			btn.disabled = true;
			return callScene(sceneKey).then(r => {
				ui.addNotification(null, E('p', (r && r.message) || '场景切换完成'), 'info');
				return refresh();
			}).finally(() => { btn.disabled = false; });
		};

		const scSafe = E('button', { class: 'btn cbi-button', click: () => runScene('campus_safe', scSafe) }, '校园网稳态');
		const scDoh = E('button', { class: 'btn cbi-button', click: () => runScene('doh', scDoh) }, '加密 DNS');
		const scProxy = E('button', { class: 'btn cbi-button', click: () => runScene('proxy', scProxy) }, '科学模式');

		const tabDefs = [
			{ id: 'campus', label: '校园网防检测' },
			{ id: 'dns', label: 'DNS 与代理' },
			{ id: 'hardware', label: 'Wi-Fi 与硬件' },
			{ id: 'tools', label: '工具箱' }
		];

		const tabBtns = tabDefs.map(t => E('button', {
			class: 've-tab' + (this.activeTab === t.id ? ' active' : ''),
			click: () => {
				this.activeTab = t.id;
				if (window.history && window.history.replaceState) {
					window.history.replaceState(null, '', '#' + t.id);
				}
				this.buildContent(data, container);
			}
		}, t.label));

		let bodyNode;
		if (this.activeTab === 'campus') bodyNode = this.renderCampusTab(data, refresh);
		else if (this.activeTab === 'dns') bodyNode = this.renderDnsTab(data, refresh);
		else if (this.activeTab === 'hardware') bodyNode = this.renderHardwareTab(data, refresh);
		else bodyNode = this.renderToolsTab(data, refresh);

		const root = E('div', { class: 've-wrap' }, [
			// Always-visible Top Summary Strip (includes active DHCP clients)
			E('div', { class: 've-strip' }, [
				E('div', { class: 've-strip-items' }, [
					E('span', { class: 've-strip-kv' }, ['WAN ', E('strong', {}, s.wan_ip || '--')]),
					E('span', { class: 've-strip-kv' }, ['在线 ', E('strong', {}, fmtUptime(s.wan_uptime))]),
					E('span', { class: 've-strip-kv' }, ['活跃设备 ', E('strong', {}, String(s.dhcp_clients || 0) + ' 台')]),
					E('span', { class: 've-strip-kv' }, ['温度 ', E('strong', {}, (dl.temp_c || '--') + '°C / ' + (dl.fan_rpm || '0') + ' RPM')]),
					E('span', { class: 've-badge ' + (c.ua3f_running === 1 ? 'ok' : 'warn') }, c.ua3f_running === 1 ? 'UA3F 开' : 'UA3F 关'),
					E('span', { class: 've-badge ' + (dn.pw_enabled === '1' ? 'ok' : (dn.dp_running === 1 ? 'ok' : '')) },
						dn.pw_enabled === '1' ? 'PassWall2' : (dn.dp_running === 1 ? 'Dnsproxy DoH' : '直连 DNS'))
				]),
				E('button', { class: 'btn cbi-button', click: () => refresh() }, '刷新状态')
			]),

			// Capsule Tabs + One-Click Scene Bar
			E('div', { class: 've-bar-row' }, [
				E('div', { class: 've-tabs' }, tabBtns),
				E('div', { class: 've-scenes' }, [
					E('span', { class: 've-sub', style: 'margin-right:2px;' }, '场景一键切:'),
					scSafe, scDoh, scProxy
				])
			]),

			bodyNode
		]);

		container.innerHTML = '';
		container.appendChild(root);
	},

	render: function (data) {
		const container = E('div', {});
		this.buildContent(data, container);
		return container;
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
