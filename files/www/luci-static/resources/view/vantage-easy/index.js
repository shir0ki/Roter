'use strict';
'require view';
'require rpc';
'require ui';

const callOverview = rpc.declare({ object: 'vantage.easy', method: 'overview', expect: {} });
const callPw2Panel = rpc.declare({ object: 'vantage.easy', method: 'pw2_panel', expect: {} });
const callPw2Conns = rpc.declare({ object: 'vantage.easy', method: 'pw2_conns', expect: {} });
const callSetPw2Acl = rpc.declare({
	object: 'vantage.easy', method: 'set_pw2_acl',
	params: ['rule_id', 'remarks', 'source', 'mode', 'node', 'tcp_on', 'udp_on'],
	expect: {}
});
const callSetPw2Shunt = rpc.declare({
	object: 'vantage.easy', method: 'set_pw2_shunt',
	params: ['group', 'action', 'domain'],
	expect: {}
});
const callSetPw2Log = rpc.declare({ object: 'vantage.easy', method: 'set_pw2_log', params: ['enabled'], expect: {} });
const callHealth = rpc.declare({ object: 'vantage.easy', method: 'campus_health', expect: {} });
const callWanReconnect = rpc.declare({ object: 'vantage.easy', method: 'wan_reconnect', expect: {} });
const callSetCampus = rpc.declare({
	object: 'vantage.easy', method: 'set_campus',
	params: ['campus_mode', 'ua3f_mode', 'ua3f_ua', 'ua3f_bypass443', 'nft_ttl', 'nft_tcpts', 'nft_ipid'],
	expect: {}
});
const callSetWatchdog = rpc.declare({ object: 'vantage.easy', method: 'set_watchdog', params: ['enabled'], expect: {} });
const callSetNat = rpc.declare({ object: 'vantage.easy', method: 'set_nat', params: ['hnat_enabled', 'flow_sw', 'fullcone'], expect: {} });
const callSetMac = rpc.declare({ object: 'vantage.easy', method: 'set_mac_clone', params: ['wan_mac', 'wan_hostname', 'wan_sendcid'], expect: {} });
const callSetDp = rpc.declare({
	object: 'vantage.easy', method: 'set_dnsproxy',
	params: ['enabled', 'upstream', 'bootstrap', 'filter_aaaa', 'allservers'],
	expect: {}
});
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

function fmtBytes(b) {
	const n = Number(b) || 0;
	if (n <= 0) return '0 B';
	if (n < 1024) return n + ' B';
	if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
	if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
	return (n / 1073741824).toFixed(2) + ' GB';
}

function getHashTab() {
	const h = (window.location.hash || '').replace('#', '');
	if (h === 'pw2') return 'proxy';
	if (h === 'dns') return 'network';
	if (h === 'tools') return 'hardware';
	return ['campus', 'proxy', 'network', 'hardware'].includes(h) ? h : 'campus';
}

function makeToggleSwitch(checked, onChange) {
	const inp = E('input', { type: 'checkbox', checked: checked ? 'checked' : null });
	inp.addEventListener('change', () => onChange(inp.checked));
	const lbl = E('label', { class: 've-switch' }, [inp, E('span', { class: 've-slider' })]);
	return { inp, lbl };
}

function createDualEnginePanel(d) {
	let dpOn = d.dp_enabled === '1';
	let pwOn = d.pw_enabled === '1';
	if (dpOn && pwOn) dpOn = false;

	const statusBadge = E('span', { class: 've-badge' }, '');
	const cardDp = E('div', { class: 've-toggle-card' });
	const cardPw = E('div', { class: 've-toggle-card' });

	let swDp, swPw;

	const syncUi = () => {
		swDp.inp.checked = dpOn;
		swPw.inp.checked = pwOn;
		cardDp.className = 've-toggle-card' + (dpOn ? ' on' : '');
		cardPw.className = 've-toggle-card' + (pwOn ? ' on' : '');
		if (dpOn) {
			statusBadge.className = 've-badge ok';
			statusBadge.textContent = '待生效：加密 DNS';
		} else if (pwOn) {
			statusBadge.className = 've-badge ok';
			statusBadge.textContent = '待生效：PassWall2 代理';
		} else {
			statusBadge.className = 've-badge';
			statusBadge.textContent = '待生效：系统默认直连';
		}
	};

	swDp = makeToggleSwitch(dpOn, (val) => {
		dpOn = val;
		if (dpOn) pwOn = false;
		syncUi();
	});
	swPw = makeToggleSwitch(pwOn, (val) => {
		pwOn = val;
		if (pwOn) dpOn = false;
		syncUi();
	});

	cardDp.appendChild(E('div', {}, [
		E('strong', {}, '加密 DNS (Dnsproxy)'),
		E('div', { class: 've-sub' }, '本地 DoH 解析，与代理互斥')
	]));
	cardDp.appendChild(swDp.lbl);

	cardPw.appendChild(E('div', {}, [
		E('strong', {}, '代理加速 (PassWall2)'),
		E('div', { class: 've-sub' }, '按规则分流，与加密 DNS 互斥')
	]));
	cardPw.appendChild(swPw.lbl);

	syncUi();

	return {
		node: E('div', {}, [
			E('div', { class: 've-engine-grid' }, [cardDp, cardPw]),
			E('div', { style: 'margin-bottom:10px;' }, [statusBadge])
		]),
		getState: () => ({ dpOn, pwOn })
	};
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
	lastHealthText: '点击「连通性体检」检测网关、DNS 与外网状态。',
	pw2Panel: null,
	pw2Conns: null,
	connFilter: 'all',
	connSearch: '',
	connAutoRefresh: false,
	connTimer: null,
	shuntGroup: 'DirectFront',
	openDevKey: null,

	load: function () {
		ensureCss();
		this.activeTab = getHashTab();
		return Promise.all([callOverview(), callPw2Panel(), callPw2Conns()]).then(res => {
			this.pw2Panel = res[1] || {};
			this.pw2Conns = res[2] || {};
			return res[0] || {};
		});
	},

	stopConnTimer: function () {
		if (this.connTimer) {
			clearInterval(this.connTimer);
			this.connTimer = null;
		}
	},

	// -----------------------------------------------------------------------
	// Tab 1: 校园网防检测 (双模式隔离 + 急救 & 看门狗 + 折叠底层伪装)
	// -----------------------------------------------------------------------
	renderCampusTab: function (data, refresh) {
		const s = (data && data.summary) || {};
		const c = (data && data.campus) || {};
		const hnatOn = c.hnat_hook === 'enabled' || c.mtkhnat_enable === '1';

		// Dual-mode state
		let selMode = (c.campus_mode === 'ua3f' || c.ua3f_running === 1) ? 'ua3f' : 'kernel';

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

		const uaMode = E('select', { class: 've-sel' }, [
			E('option', { value: 'TPROXY', selected: c.ua3f_mode === 'TPROXY' ? 'selected' : null }, 'TPROXY'),
			E('option', { value: 'NFQUEUE', selected: c.ua3f_mode === 'NFQUEUE' ? 'selected' : null }, 'NFQUEUE'),
			E('option', { value: 'REDIRECT', selected: c.ua3f_mode === 'REDIRECT' ? 'selected' : null }, 'REDIRECT')
		]);
		const uaStr = E('input', { class: 've-inp', value: c.ua3f_ua || 'FFF' });
		const ua443 = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: c.ua3f_bypass443 !== '0' ? 'selected' : null }, '放行 443 HTTPS（推荐）'),
			E('option', { value: '0', selected: c.ua3f_bypass443 === '0' ? 'selected' : null }, '接管 443')
		]);

		const uaErrPre = E('pre', { class: 've-pre' }, '点击「刷新日志」加载最近记录。');
		const uaErrBtn = E('button', {
			class: 'btn cbi-button',
			style: 'margin-top:8px;',
			click: () => {
				uaErrBtn.disabled = true;
				uaErrPre.textContent = '拉取中...';
				return callDiag('ua3f_err', '', '').then(r => { uaErrPre.textContent = (r && r.output) || '(无记录)'; })
					.finally(() => { uaErrBtn.disabled = false; });
			}
		}, '刷新日志');

		const ua3fBox = E('div', {
			class: 've-ua3f-box',
			style: selMode === 'ua3f' ? '' : 'display:none;'
		}, [
			E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '放行 443 HTTPS'), ua443]),
			E('div', { class: 've-row' }, [
				E('div', { class: 've-lbl' }, '模式 / UA 字符串'),
				E('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:6px;' }, [uaMode, uaStr])
			]),
			E('details', { class: 've-details-sm' }, [
				E('summary', {}, '查看 UA3F 日志'),
				uaErrBtn,
				uaErrPre
			])
		]);

		const saveCampusBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				saveCampusBtn.disabled = true;
				return callSetCampus(
					selMode,
					uaMode.value,
					uaStr.value,
					ua443.value,
					nftTtl.value,
					nftTs.value,
					nftId.value
				).then(r => {
					ui.addNotification(null, E('p', (r && r.message) || '已保存'), 'info');
					return refresh();
				}).finally(() => { saveCampusBtn.disabled = false; });
			}
		}, '保存并应用');

		const cardA = E('button', { type: 'button', class: 've-mode-card' + (selMode === 'kernel' ? ' active' : '') }, [
			E('div', { class: 've-mode-title' }, [
				E('span', {}, '原生内核模式'),
				E('span', { class: 've-badge ok' }, '推荐')
			]),
			E('div', { class: 've-mode-desc' }, '仅启用 TTL 64、清除 TCP 时间戳与归零 IPID，自动关闭 UA3F，无额外转发开销。')
		]);
		const cardB = E('button', { type: 'button', class: 've-mode-card' + (selMode === 'ua3f' ? ' active' : '') }, [
			E('div', { class: 've-mode-title' }, [
				E('span', {}, '内核 + UA 改写'),
				E('span', { class: 've-badge ' + (c.ua3f_running === 1 ? 'ok' : 'warn') }, c.ua3f_running === 1 ? 'UA3F 运行中' : '完整防护')
			]),
			E('div', { class: 've-mode-desc' }, '在内核规则基础上启用 UA3F 改写 HTTP User-Agent，默认放行 443 HTTPS。')
		]);

		const setModeUi = (m) => {
			selMode = m;
			cardA.className = 've-mode-card' + (m === 'kernel' ? ' active' : '');
			cardB.className = 've-mode-card' + (m === 'ua3f' ? ' active' : '');
			ua3fBox.style.display = (m === 'ua3f') ? '' : 'none';
			
		};
		cardA.addEventListener('click', () => setModeUi('kernel'));
		cardB.addEventListener('click', () => setModeUi('ua3f'));

		// Emergency Health + WAN Reconnect
		const healthPre = E('pre', { class: 've-pre' }, this.lastHealthText);
		const healthBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				healthBtn.disabled = true;
				healthPre.textContent = '正在检测连通性...';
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
		}, '连通性体检');

		const reconnBtn = E('button', {
			class: 'btn cbi-button',
			click: () => {
				reconnBtn.disabled = true;
				return callWanReconnect().then(r => {
					ui.addNotification(null, E('p', (r && r.message) || '已执行 ifup wan'), 'info');
					setTimeout(() => refresh(), 3500);
				}).finally(() => { reconnBtn.disabled = false; });
			}
		}, '重连 WAN');

		// Watchdog
		const wdOn = c.wd_enabled === 1;
		const wdLogPre = E('pre', { class: 've-pre' }, '点击「刷新日志」加载最近记录。');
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
				wdLogPre.textContent = '读取日志中...';
				return callDiag('watchdog_log', '', '').then(r => { wdLogPre.textContent = (r && r.output) || '(无记录)'; })
					.finally(() => { wdLogBtn.disabled = false; });
			}
		}, '刷新日志');

		const wdBadgeCls = c.wd_mode === 'missing' ? '' : (wdOn ? 'ok' : 'warn');
		const wdBadgeTxt = c.wd_mode === 'missing' ? '未安装' : (wdOn ? ('运行中 · ' + c.wd_mode) : '已暂停');

		// Collapsed Advanced Low-Level Spoofing (<details>)
		const hnatSel = E('select', { class: 've-sel' }, [
			E('option', { value: '0', selected: !hnatOn ? 'selected' : null }, '关闭（校园网推荐）'),
			E('option', { value: '1', selected: hnatOn ? 'selected' : null }, '开启硬件加速')
		]);
		const swSel = E('select', { class: 've-sel' }, [
			E('option', { value: '0', selected: c.flow_sw !== '1' ? 'selected' : null }, '关闭软件分流'),
			E('option', { value: '1', selected: c.flow_sw === '1' ? 'selected' : null }, '开启软件分流')
		]);
		const fcSel = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: c.fullcone === '1' ? 'selected' : null }, '开启 FullCone NAT'),
			E('option', { value: '0', selected: c.fullcone !== '1' ? 'selected' : null }, '关闭')
		]);
		const wanMac = E('input', { class: 've-inp', value: c.wan_mac || '', placeholder: '例如 AA:BB:CC:DD:EE:FF（留空恢复默认）' });
		const wanHost = E('select', { class: 've-sel' }, [
			E('option', { value: '*', selected: c.wan_hostname === '*' ? 'selected' : null }, '隐藏设备名 (hostname=*)'),
			E('option', { value: 'OpenWrt', selected: c.wan_hostname !== '*' ? 'selected' : null }, '默认不隐藏')
		]);
		const cidVal = ['hardware', 'none', 'auto'].includes(c.wan_sendcid) ? c.wan_sendcid : 'auto';
		const wanCid = E('select', { class: 've-sel' }, [
			E('option', { value: 'hardware', selected: cidVal === 'hardware' ? 'selected' : null }, 'hardware（模拟电脑/手机，推荐）'),
			E('option', { value: 'none', selected: cidVal === 'none' ? 'selected' : null }, 'none（不发 ClientID）'),
			E('option', { value: 'auto', selected: cidVal === 'auto' ? 'selected' : null }, 'auto（OpenWrt 默认 DUID）')
		]);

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
		}, '保存并重连 WAN');

		return E('div', { class: 've-wrap' }, [
			// Section 1: Dual-Mode Anti-Detection
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', {}, [
						E('div', { class: 've-title' }, '校园网防检测模式'),
						E('div', { class: 've-sub' }, '按需选择防检测强度，内核规则实时生效')
					]),
					E('span', { class: 've-badge ok' }, c.campus_mode === 'ua3f' ? '内核 + UA3F' : '原生内核')
				]),
				E('div', { class: 've-mode-grid' }, [cardA, cardB]),
				E('div', { class: 've-row' }, [
					E('div', { class: 've-lbl' }, '内核 L3 三件套'),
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
				ua3fBox,
				E('div', { class: 've-actions' }, [saveCampusBtn])
			]),

			// Section 2: Emergency Health + Blackhole Watchdog
			E('div', { class: 've-grid' }, [
				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [
						E('div', {}, [
							E('div', { class: 've-title' }, '连通性体检与重连'),
							E('div', { class: 've-sub' }, 'WAN: ' + (s.wan_ip || '--') + ' · 在线: ' + fmtUptime(s.wan_uptime))
						]),
						E('div', { class: 've-actions', style: 'margin-top:0;' }, [healthBtn, reconnBtn])
					]),
					healthPre
				]),

				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [
						E('div', {}, [
							E('div', { class: 've-title' }, '断网看门狗'),
							E('div', { class: 've-sub' }, '检测到断网异常时自动重连 WAN')
						]),
						E('span', { class: 've-badge ' + wdBadgeCls }, wdBadgeTxt)
					]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '累计触发重连'), E('div', { class: 've-mono' }, String(c.wd_reconn_cnt || 0) + ' 次')]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '最近一次记录'), E('div', { class: 've-mono', style: 'word-break:break-all;' }, c.wd_last_event || '暂无黑洞记录')]),
					E('div', { class: 've-actions', style: 'margin-top:6px;' }, [wdToggleBtn]),
					E('details', { class: 've-details-sm' }, [
						E('summary', {}, '查看看门狗日志'),
						wdLogBtn,
						wdLogPre
					])
				])
			]),

			// Section 3: Collapsed Low-Level Spoofing (<details>)
			E('details', { class: 've-details' }, [
				E('summary', {}, '高级网络与伪装（HNAT / MAC / DHCP） · HNAT: ' + (c.hnat_hook || 'unknown') + ' · ClientID: ' + cidVal),
				E('div', { class: 've-details-inner ve-grid' }, [
					E('div', {}, [
						E('div', { class: 've-warn-box' }, '校园网环境建议关闭 HNAT，避免触发防共享检测。'),
						E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'MTK HNAT'), hnatSel]),
						E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '软件分流'), swSel]),
						E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'FullCone NAT'), fcSel]),
						E('div', { class: 've-actions' }, [saveNatBtn])
					]),
					E('div', {}, [
						E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'WAN MAC 克隆'), wanMac]),
						E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'DHCP Hostname'), wanHost]),
						E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'DHCP ClientID'), wanCid]),
						E('div', { class: 've-actions' }, [saveMacBtn])
					])
				])
			])
		]);
	},

	renderNetworkPath: function (data, panel) {
		const s = (data && data.summary) || {};
		const c = (data && data.campus) || {};
		const d = (data && data.dns) || {};
		const nodes = Array.isArray(d.pw_nodes) ? d.pw_nodes : [];
		const devices = Array.isArray(panel.devices) ? panel.devices : [];
		const counts = panel.counts || {};

		const pwOn = d.pw_enabled === '1';
		const dpOn = d.dp_running === 1 || d.dp_enabled === '1';
		const activeNode = nodes.find(n => n.id === d.pw_node);
		const nodeName = activeNode ? (activeNode.remarks || activeNode.id) : (d.pw_node && d.pw_node !== 'nil' ? d.pw_node : '未选择节点');

		const onlineDevs = devices.filter(x => x.online === 1);
		const directCnt = onlineDevs.filter(x => x.mode === 'direct').length;
		const globalCnt = onlineDevs.filter(x => x.mode === 'global').length;
		const shuntCnt = onlineDevs.filter(x => x.mode === 'shunt').length;
		const proxyCnt = shuntCnt + globalCnt;

		const mkDots = (n, cls) => {
			const cap = Math.min(Math.max(n, 0), 10);
			const arr = [];
			for (let i = 0; i < cap; i++) arr.push(E('span', { class: 've-dot ' + cls }));
			if (cap === 0) arr.push(E('span', { class: 've-dot gray' }));
			return E('span', { class: 've-dots' }, arr);
		};

		const svgNS = 'http://www.w3.org/2000/svg';
		const svg = document.createElementNS(svgNS, 'svg');
		svg.setAttribute('class', 've-branch-svg');
		svg.setAttribute('viewBox', '0 0 64 148');
		const pTop = document.createElementNS(svgNS, 'path');
		pTop.setAttribute('d', 'M 0 74 C 28 74, 30 34, 64 34');
		pTop.setAttribute('fill', 'none');
		pTop.setAttribute('stroke', pwOn ? '#3b82f6' : 'var(--line-2, #6b7280)');
		pTop.setAttribute('stroke-width', pwOn ? '2' : '1.5');
		if (!pwOn) pTop.setAttribute('stroke-dasharray', '4 4');
		const pBot = document.createElementNS(svgNS, 'path');
		pBot.setAttribute('d', 'M 0 74 C 28 74, 30 114, 64 114');
		pBot.setAttribute('fill', 'none');
		pBot.setAttribute('stroke', '#10b981');
		pBot.setAttribute('stroke-width', '2');
		svg.appendChild(pTop);
		svg.appendChild(pBot);

		const wanDnsTxt = pwOn ? 'PassWall2 内置分流 DNS' : (dpOn ? 'Dnsproxy DoH (#5453)' : '网关 ' + (s.wan_gw || '--'));
		const campusTag = c.campus_mode === 'ua3f' ? 'L3 + UA3F' : '原生极速 L3';

		return E('div', { class: 've-path-card' }, [
			E('div', { class: 've-head', style: 'margin-bottom:8px;' }, [
				E('div', { class: 've-title' }, '网络路径'),
				E('span', { class: 've-badge ' + (pwOn ? 'info' : 'ok') },
					pwOn ? ('科学分流中 · ' + nodeName) : (dpOn ? '加密 DoH 直连' : '默认直连模式'))
			]),
			E('div', { class: 've-path-flow' }, [
				// Left Node: Internet / Campus WAN
				E('div', { class: 've-node' }, [
					E('div', { class: 've-node-ico' }, '🌐'),
					E('div', {}, [
						E('div', { class: 've-sub', style: 'margin-top:0;' }, '互联网 / 校园网'),
						E('div', { class: 've-node-title ve-mono' }, s.wan_ip || '--'),
						E('div', { class: 've-node-sub' }, wanDnsTxt)
					])
				]),

				// Horizontal Link Left -> Center
				E('div', { class: 've-link-mid' }, [
					E('div', { class: 've-link-meta' }, campusTag),
					E('div', { class: 've-link-line' }),
					E('div', { class: 've-link-meta' }, 'eth0 · WAN')
				]),

				// Center Hero Node: Router
				E('div', { class: 've-node hero' }, [
					E('div', { class: 've-node-ico lime' }, '⚡'),
					E('div', {}, [
						E('div', { class: 've-sub', style: 'margin-top:0;' }, '本机路由'),
						E('div', { class: 've-node-title' }, s.router_model || s.router_hostname || 'OpenWrt Router'),
						E('div', { class: 've-node-sub' }, (s.lan_ip || '--') + ' · 已运行 ' + fmtUptime(s.wan_uptime))
					])
				]),

				// Smooth Bezier Branch SVG
				svg,

				// Right 2 Branches (Upper: Proxy Path / Lower: Direct Path)
				E('div', { class: 've-branches' }, [
					E('div', { class: 've-branch-box ' + (pwOn ? 'active-proxy' : 'dashed') }, [
						E('div', {}, [
							E('span', { class: 've-node-tag ' + (pwOn ? 'proxy' : 'off') }, pwOn ? '代理链路' : '代理已暂停'),
							E('span', { class: 've-sub', style: 'margin-left:6px;' }, pwOn ? 'PassWall2' : '已关闭')
						]),
						E('div', { class: 've-node-title' }, pwOn ? nodeName : '未启用代理节点'),
						E('div', { class: 've-dots-line' }, [
							mkDots(pwOn ? proxyCnt : 0, 'blue'),
							E('span', {}, pwOn ? (shuntCnt + ' 台分流 · ' + globalCnt + ' 台全局代理') : '全部终端走直连')
						])
					]),

					E('div', { class: 've-branch-box active-direct' }, [
						E('div', {}, [
							E('span', { class: 've-node-tag direct' }, '直连链路'),
							panel.wifi_freq_5g ? E('span', { class: 've-sub', style: 'margin-left:6px;' }, '5G ' + panel.wifi_freq_5g + 'MHz') : ''
						]),
						E('div', { class: 've-node-title' }, dpOn ? '加密 DNS 直连' : '默认直连'),
						E('div', { class: 've-dots-line' }, [
							mkDots(counts.online || onlineDevs.length, 'green'),
							E('span', {}, '在线 ' + (counts.online || 0) + ' 台（活跃 ' + (counts.active || 0) + ' · 强制直连 ' + directCnt + ' 台）')
						])
					])
				])
			])
		]);
	},

	// -----------------------------------------------------------------------
	// Tab 2: 代理与分流 (PassWall2 总开关 + MTK 真实设备 ACL + 域名分流 + 实时连接流)
	// -----------------------------------------------------------------------
	renderProxyTab: function (data, refresh) {
		const d = (data && data.dns) || {};
		const nodes = Array.isArray(d.pw_nodes) ? d.pw_nodes : [];
		const panel = this.pw2Panel || {};
		const devices = Array.isArray(panel.devices) ? panel.devices : [];
		const counts = panel.counts || {};
		const shunts = panel.shunts || {};
		const cdata = this.pw2Conns || {};
		const allConns = Array.isArray(cdata.conns) ? cdata.conns : [];
		const logOn = (cdata.log_enabled === '1' || panel.log_enabled === '1');

		// 1. Dual Mutually-Exclusive Engine Toggles + PassWall2 Node Selector
		const dualProxy = createDualEnginePanel(d);
		const nodeOpts = [E('option', { value: 'nil', selected: d.pw_node === 'nil' ? 'selected' : null }, '-- 不选择节点 --')];
		nodes.forEach(n => nodeOpts.push(E('option', { value: n.id, selected: d.pw_node === n.id ? 'selected' : null }, n.remarks || n.id)));
		const pwNode = E('select', { class: 've-sel' }, nodeOpts);
		const savePwBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				savePwBtn.disabled = true;
				const st = dualProxy.getState();
				let p;
				if (st.pwOn) {
					p = callSetPw2('1', pwNode.value);
				} else if (st.dpOn) {
					p = callSetDp('1', d.dp_upstream || '', d.dp_bootstrap || '', d.filter_aaaa || '0', d.allservers || '0');
				} else {
					p = callSetPw2('0', pwNode.value)
						.then(() => callSetDp('0', d.dp_upstream || '', d.dp_bootstrap || '', d.filter_aaaa || '0', d.allservers || '0'))
						.then(() => ({ ok: true, message: '已同时关闭 Dnsproxy 与 PassWall2，恢复系统默认直连 DNS' }));
				}
				return p.then(r => {
					ui.addNotification(null, E('p', (r && r.message) || '已保存'), (r && r.ok === false) ? 'error' : 'info');
					return refresh();
				}).finally(() => { savePwBtn.disabled = false; });
			}
		}, '保存并应用');

		// 2. Fig1-Style Sleek Device Shunt Cards + [分流 | 直连 | 全局] + 详情 Drawer
		const devRows = devices.length ? devices.map(dev => {
			const devKey = dev.rule_id || dev.ip || dev.mac || dev.hostname;
			const isOpen = this.openDevKey === devKey;

			const nOpts = [E('option', { value: 'default', selected: dev.node === 'default' ? 'selected' : null }, '跟随全局默认（分流）')];
			nodes.forEach(n => {
				const tag = n.protocol === '_shunt' ? '[分流] ' : '[代理] ';
				nOpts.push(E('option', { value: n.id, selected: dev.node === n.id ? 'selected' : null }, tag + (n.remarks || n.id)));
			});
			const nodeSel = E('select', { class: 've-sel', style: 'width:auto;min-width:160px;' }, nOpts);
			const tcpChk = E('input', { type: 'checkbox', checked: dev.tcp_on ? 'checked' : null });
			const udpChk = E('input', { type: 'checkbox', checked: dev.udp_on ? 'checked' : null });

			const submitAcl = (nextMode, btnEl) => {
				if (btnEl) btnEl.disabled = true;
				return callSetPw2Acl(
					dev.rule_id || '',
					dev.remarks || dev.hostname || dev.ip,
					dev.ip || dev.mac || '',
					nextMode,
					nodeSel.value,
					tcpChk.checked ? '1' : '0',
					udpChk.checked ? '1' : '0'
				).then(r => {
					ui.addNotification(null, E('p', (r && r.message) || '已保存设备分流策略'), 'info');
					return refresh();
				}).finally(() => { if (btnEl) btnEl.disabled = false; });
			};

			const mkSeg = (mVal, lbl, extraCls) => {
				const isAct = dev.mode === mVal;
				const b = E('button', {
					type: 'button',
					class: 've-seg-btn' + (isAct ? (' active ' + (extraCls || '')) : ''),
					click: () => {
						if (isAct) return;
						return submitAcl(mVal, b);
					}
				}, lbl);
				return b;
			};

			const saveDetailBtn = E('button', {
				type: 'button',
				class: 'btn cbi-button cbi-button-apply',
				click: () => {
					const selObj = nodes.find(n => n.id === nodeSel.value);
					const nextM = (nodeSel.value === 'default' || (selObj && selObj.protocol === '_shunt')) ? 'shunt' : 'global';
					return submitAcl(nextM, saveDetailBtn);
				}
			}, '保存节点与协议');

			const drawerEl = E('div', {
				class: 've-dev-drawer',
				style: isOpen ? '' : 'display:none;'
			}, [
				E('div', { style: 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;' }, [
					E('span', { class: 've-lbl' }, '指定节点'),
					nodeSel,
					E('label', { class: 've-lbl', style: 'display:inline-flex;align-items:center;gap:4px;cursor:pointer;' }, [tcpChk, '代理 TCP']),
					E('label', { class: 've-lbl', style: 'display:inline-flex;align-items:center;gap:4px;cursor:pointer;' }, [udpChk, '代理 UDP'])
				]),
				saveDetailBtn
			]);

			const detailBtn = E('button', {
				type: 'button',
				class: 'btn cbi-button',
				click: () => {
					const nowHidden = drawerEl.style.display === 'none';
					drawerEl.style.display = nowHidden ? '' : 'none';
					detailBtn.textContent = nowHidden ? '收起' : '详情';
					this.openDevKey = nowHidden ? devKey : null;
				}
			}, isOpen ? '收起' : '详情');

			const stCls = dev.state === 'active' ? 'ok' : (dev.state === 'stale' ? 'warn' : '');
			const stLbl = dev.state === 'active' ? '活跃' : (dev.state === 'stale' ? '休眠' : '离线');
			const metaParts = [];
			if (dev.wifi_band) metaParts.push(dev.wifi_band + (dev.wifi_freq ? ' ' + dev.wifi_freq + 'MHz' : ''));
			if (dev.ip) metaParts.push(dev.ip);
			if (dev.mac) metaParts.push(dev.mac);
			const rateTxt = (dev.rx_bytes > 0 || dev.tx_bytes > 0)
				? ('↓ ' + fmtBytes(dev.rx_bytes) + '  ↑ ' + fmtBytes(dev.tx_bytes))
				: '';

			return E('div', { class: 've-dev-card' }, [
				E('div', { class: 've-dev-main' }, [
					E('div', { class: 've-dev-info' }, [
						E('div', { class: 've-dev-name-row' }, [
							E('span', { class: 've-dev-name' }, dev.remarks || dev.hostname || '--'),
							E('span', { class: 've-badge ' + stCls }, stLbl),
							dev.wifi_band ? E('span', { class: 've-badge info' }, dev.wifi_band + (dev.wifi_mlo ? ' MLO' : '')) : ''
						]),
						E('div', { class: 've-sub ve-mono', style: 'margin-top:4px;' }, metaParts.join(' · ') || '--')
					]),
					E('div', { class: 've-dev-right' }, [
						rateTxt ? E('span', { class: 've-dev-rate' }, rateTxt) : '',
						E('div', { class: 've-seg' }, [
							mkSeg('shunt', '分流', ''),
							mkSeg('direct', '直连', 'direct'),
							mkSeg('global', '全局', 'global')
						]),
						detailBtn
					])
				]),
				drawerEl
			]);
		}) : [E('div', { class: 've-sub' }, '暂无活跃设备或 PassWall2 ACL 规则')];

		// 3. Domain Shunt Rules
		const quickDom = E('input', { class: 've-inp', placeholder: '输入域名，例如 openai.com' });
		const addDirectBtn = E('button', {
			class: 'btn cbi-button',
			click: () => {
				if (!quickDom.value.trim()) return;
				addDirectBtn.disabled = true;
				return callSetPw2Shunt('DirectFront', 'add', quickDom.value.trim())
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已加入 DirectFront'), 'info'); return refresh(); })
					.finally(() => { addDirectBtn.disabled = false; });
			}
		}, '加入直连');
		const addProxyBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				if (!quickDom.value.trim()) return;
				addProxyBtn.disabled = true;
				return callSetPw2Shunt('ProxyFront', 'add', quickDom.value.trim())
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已加入 ProxyFront'), 'info'); return refresh(); })
					.finally(() => { addProxyBtn.disabled = false; });
			}
		}, '加入代理');

		const groupNames = ['DirectFront', 'ProxyFront', 'DirectGame', 'ProxyGame'];
		const groupSel = E('select', {
			class: 've-sel',
			style: 'width:auto;',
			change: (ev) => { this.shuntGroup = ev.target.value; refresh(); }
		}, groupNames.map(g => E('option', { value: g, selected: this.shuntGroup === g ? 'selected' : null }, g + ' (' + ((shunts[g] || []).length) + ')')));

		const addToCurBtn = E('button', {
			class: 'btn cbi-button',
			click: () => {
				if (!quickDom.value.trim()) return;
				return callSetPw2Shunt(this.shuntGroup, 'add', quickDom.value.trim())
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已添加'), 'info'); return refresh(); });
			}
		}, '加入当前分组');

		const curDomains = Array.isArray(shunts[this.shuntGroup]) ? shunts[this.shuntGroup] : [];
		const shuntRows = curDomains.length ? curDomains.map(dom => E('div', { class: 've-list-row' }, [
			E('span', { class: 've-mono' }, dom),
			E('button', {
				class: 'btn cbi-button',
				click: () => callSetPw2Shunt(this.shuntGroup, 'del', dom).then(() => refresh())
			}, '删除')
		])) : [E('div', { class: 've-sub' }, this.shuntGroup + ' 暂无域名规则')];

		// 4. Live Clash-Style Connection Stream
		const connTbody = E('tbody', {});
		const renderConnRows = (list) => {
			connTbody.innerHTML = '';
			const q = (this.connSearch || '').toLowerCase();
			const filtered = list.filter(item => {
				if (this.connFilter === 'proxy' && item.route !== 'proxy') return false;
				if (this.connFilter === 'direct' && item.route !== 'direct') return false;
				if (this.connFilter === 'udp' && item.proto !== 'UDP') return false;
				if (q) {
					const hay = ((item.device || '') + ' ' + (item.src_ip || '') + ' ' + (item.target || '') + ' ' + (item.outbound || '')).toLowerCase();
					if (!hay.includes(q)) return false;
				}
				return true;
			});

			if (!filtered.length) {
				connTbody.appendChild(E('tr', {}, [
					E('td', { colspan: '6', style: 'text-align:center;padding:18px;color:var(--text-2);' },
						logOn ? '暂无匹配记录' : '未开启访问日志，请点击上方「开启日志」')
				]));
				return;
			}

			filtered.forEach(item => {
				const protoCls = item.proto === 'UDP' ? 'warn' : 'info';
				const routeCls = item.route === 'direct' ? 'ok' : (item.route === 'block' ? 'err' : 'warn');
				const routeLbl = item.route === 'direct' ? '直连' : (item.route === 'block' ? '拦截' : '代理');

				const mkQuickBtn = (lbl, grp) => E('button', {
					class: 'btn cbi-button',
					style: 'padding:2px 7px;font-size:11px;',
					click: () => callSetPw2Shunt(grp, 'add', item.host || item.target)
						.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已写入规则'), 'info'); return refresh(); })
				}, lbl);

				connTbody.appendChild(E('tr', {}, [
					E('td', { class: 've-mono', style: 'white-space:nowrap;' }, item.time || '--'),
					E('td', { style: 'white-space:nowrap;' }, [
						E('strong', {}, item.device || item.src_ip || '--'),
						item.device && item.device !== item.src_ip ? E('div', { class: 've-sub' }, item.src_ip) : ''
					]),
					E('td', {}, E('span', { class: 've-badge ' + protoCls }, item.proto || 'TCP')),
					E('td', { class: 've-mono', style: 'word-break:break-all;' }, item.target || '--'),
					E('td', { style: 'white-space:nowrap;' }, [
						E('span', { class: 've-badge ' + routeCls }, routeLbl),
						item.outbound ? E('span', { class: 've-sub', style: 'margin-left:5px;' }, item.outbound) : ''
					]),
					E('td', { style: 'white-space:nowrap;' }, [
						E('div', { style: 'display:flex;gap:4px;' }, [
							mkQuickBtn('拉直连', 'DirectFront'),
							mkQuickBtn('拉代理', 'ProxyFront')
						])
					])
				]));
			});
		};
		renderConnRows(allConns);

		const refreshConnsOnly = () => callPw2Conns().then(res => {
			this.pw2Conns = res || {};
			renderConnRows(Array.isArray(this.pw2Conns.conns) ? this.pw2Conns.conns : []);
		});

		const logBtn = E('button', {
			class: 'btn cbi-button ' + (logOn ? '' : 'cbi-button-apply'),
			click: () => {
				logBtn.disabled = true;
				return callSetPw2Log(logOn ? '0' : '1')
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已切换日志'), 'info'); return refresh(); })
					.finally(() => { logBtn.disabled = false; });
			}
		}, logOn ? '关闭日志' : '开启日志');

		const autoBtn = E('button', {
			class: 'btn cbi-button ' + (this.connAutoRefresh ? 'cbi-button-apply' : ''),
			click: () => {
				this.connAutoRefresh = !this.connAutoRefresh;
				this.stopConnTimer();
				if (this.connAutoRefresh) {
					this.connTimer = setInterval(() => {
						if (this.activeTab !== 'proxy') { this.stopConnTimer(); return; }
						refreshConnsOnly();
					}, 3000);
				}
				autoBtn.textContent = this.connAutoRefresh ? '3秒自动刷新: 开' : '3秒自动刷新: 关';
				autoBtn.className = 'btn cbi-button ' + (this.connAutoRefresh ? 'cbi-button-apply' : '');
			}
		}, this.connAutoRefresh ? '3秒自动刷新: 开' : '3秒自动刷新: 关');

		const filterDefs = [
			{ id: 'all', label: '全部' },
			{ id: 'proxy', label: '仅代理' },
			{ id: 'direct', label: '仅直连' },
			{ id: 'udp', label: '仅 UDP' }
		];
		const filterBtns = filterDefs.map(f => E('button', {
			class: 'btn cbi-button ' + (this.connFilter === f.id ? 'cbi-button-apply' : ''),
			click: () => {
				this.connFilter = f.id;
				filterBtns.forEach((b, idx) => {
					b.className = 'btn cbi-button ' + (filterDefs[idx].id === f.id ? 'cbi-button-apply' : '');
				});
				renderConnRows(Array.isArray((this.pw2Conns || {}).conns) ? this.pw2Conns.conns : []);
			}
		}, f.label));

		const searchInp = E('input', {
			class: 've-inp',
			style: 'max-width:220px;',
			value: this.connSearch,
			placeholder: '搜设备名或域名...',
			input: (ev) => {
				this.connSearch = ev.target.value;
				renderConnRows(Array.isArray((this.pw2Conns || {}).conns) ? this.pw2Conns.conns : []);
			}
		});

		const devSummary = '活跃 ' + (counts.active || 0) + ' / 在线 ' + (counts.online || 0) + ' 台 (租约 ' + (counts.leases || 0) + ')' +
			(panel.wifi_freq_5g ? ' · 5G ' + panel.wifi_freq_5g + 'MHz' : '');

		return E('div', { class: 've-wrap' }, [
			// 0. Vantage-Native Network & Shunt Path Topology (Fig2 fused into Fig3)
			this.renderNetworkPath(data, panel),

			// 1. Dual Engine Toggles & PassWall2 Node
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', {}, [
						E('div', { class: 've-title' }, '服务开关与全局节点'),
						E('div', { class: 've-sub' }, '加密 DNS 与代理互斥，切换后点击「保存并应用」生效')
					]),
					E('span', { class: 've-badge ' + (d.pw_enabled === '1' ? 'ok' : '') }, d.pw_enabled === '1' ? 'PassWall2 运行中' : (d.dp_running === 1 ? 'Dnsproxy 运行中' : '双关直连'))
				]),
				dualProxy.node,
				E('div', { class: 've-row', style: 'margin-bottom:0;' }, [E('div', { class: 've-lbl' }, 'PassWall2 全局节点'), pwNode]),
				E('div', { class: 've-actions' }, [savePwBtn])
			]),

			// 2. Fig1-Style Full-Width Device & Per-Device Shunt Strategy
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', {}, [
						E('div', { class: 've-title' }, '设备分流策略'),
						E('div', { class: 've-sub' }, '按终端设置「分流 / 直连 / 全局」，点「详情」可指定节点与协议')
					]),
					E('span', { class: 've-badge info' }, devSummary)
				]),
				E('div', {}, devRows)
			]),

			// 3. Domain Shunt Rules
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', {}, [
						E('div', { class: 've-title' }, '域名分流规则'),
						E('div', { class: 've-sub' }, '快速将域名加入对应分流分组')
					]),
					groupSel
				]),
				E('div', { style: 'margin-bottom:8px;' }, quickDom),
				E('div', { class: 've-actions', style: 'margin-top:0;margin-bottom:10px;' }, [addDirectBtn, addProxyBtn, addToCurBtn]),
				E('div', { class: 've-shunt-list' }, shuntRows)
			]),

			// 4. Live Clash-Style Connection Stream
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', {}, [
						E('div', { class: 've-title' }, '实时连接'),
						E('div', { class: 've-sub' }, '最近 100 条访问记录，可直接将域名加入直连或代理')
					]),
					E('div', { class: 've-chip-row' }, [
						logBtn,
						autoBtn,
						E('button', { class: 'btn cbi-button', click: () => refreshConnsOnly() }, '立即刷新')
					])
				]),
				E('div', { class: 've-filter-bar' }, [
					E('div', { class: 've-chip-row' }, filterBtns),
					searchInp
				]),
				E('div', { class: 've-tbl-wrap' }, [
					E('table', { class: 've-tbl' }, [
						E('thead', {}, E('tr', {}, [
							E('th', {}, '时间'),
							E('th', {}, '设备'),
							E('th', {}, '协议'),
							E('th', {}, '目标域名:端口'),
							E('th', {}, '走向 / 规则'),
							E('th', {}, '快捷操作')
						])),
						connTbody
					])
				])
			])
		]);
	},

	// -----------------------------------------------------------------------
	// Tab 3: 网络与 DNS (Dnsproxy+Dnsmasq含allservers + 自定义Hosts + 端口转发与UPnP)
	// -----------------------------------------------------------------------
	renderNetworkTab: function (data, refresh) {
		const d = (data && data.dns) || {};
		const dl = (data && data.daily) || {};
		const hosts = Array.isArray(d.hosts) ? d.hosts : [];
		const pfs = Array.isArray(dl.portforwards) ? dl.portforwards : [];

		// 1. Dual Mutually-Exclusive Engine Toggles + Dnsproxy & Dnsmasq
		const dualNet = createDualEnginePanel(d);
		const dpUp = E('input', { class: 've-inp', value: d.dp_upstream || 'https://1.1.1.1/dns-query', placeholder: '多个 DoH 上游用空格分隔' });
		const dpBoot = E('input', { class: 've-inp', value: d.dp_bootstrap || '223.5.5.5:53', placeholder: '多个用空格分隔，如 223.5.5.5:53 119.29.29.29:53' });
		const dpAaaa = E('select', { class: 've-sel' }, [
			E('option', { value: '0', selected: d.filter_aaaa !== '1' ? 'selected' : null }, '关闭 AAAA 过滤'),
			E('option', { value: '1', selected: d.filter_aaaa === '1' ? 'selected' : null }, '开启 AAAA 过滤（防 IPv6 解析慢）')
		]);
		const dpAlls = E('select', { class: 've-sel' }, [
			E('option', { value: '0', selected: d.allservers !== '1' ? 'selected' : null }, '关闭并发竞速 (allservers=0)'),
			E('option', { value: '1', selected: d.allservers === '1' ? 'selected' : null }, '开启并发竞速 (allservers=1)')
		]);
		const testDom = E('input', { class: 've-inp', value: 'www.baidu.com' });
		const testOut = E('pre', { class: 've-pre' }, '点击「DNS 测速」查看本地解析耗时。');

		const saveDpBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				saveDpBtn.disabled = true;
				const st = dualNet.getState();
				let p;
				if (st.dpOn) {
					p = callSetDp('1', dpUp.value, dpBoot.value, dpAaaa.value, dpAlls.value);
				} else if (st.pwOn) {
					p = callSetDp('0', dpUp.value, dpBoot.value, dpAaaa.value, dpAlls.value)
						.then(() => callSetPw2('1', d.pw_node || 'nil'));
				} else {
					p = callSetPw2('0', d.pw_node || 'nil')
						.then(() => callSetDp('0', dpUp.value, dpBoot.value, dpAaaa.value, dpAlls.value))
						.then(() => ({ ok: true, message: '已同时关闭 Dnsproxy 与 PassWall2，恢复系统默认直连 DNS' }));
				}
				return p.then(r => {
					ui.addNotification(null, E('p', (r && r.message) || '已保存'), (r && r.ok === false) ? 'error' : 'info');
					return refresh();
				}).finally(() => { saveDpBtn.disabled = false; });
			}
		}, '保存并应用');

		const testBtn = E('button', {
			class: 'btn cbi-button',
			click: () => {
				testBtn.disabled = true;
				testOut.textContent = '测速中...';
				return callTestDns(testDom.value).then(r => {
					testOut.textContent = ((r && r.ok) ? '[解析成功] ' : '[解析失败/超时] ') + '耗时: ' + (r && r.ms !== undefined ? r.ms : '--') + ' ms\n' + ((r && r.output) || '(无输出)');
				}).finally(() => { testBtn.disabled = false; });
			}
		}, 'DNS 测速');

		// 2. Custom Hosts
		const hName = E('input', { class: 've-inp', placeholder: '域名，如 nas.home' });
		const hIp = E('input', { class: 've-inp', placeholder: 'IP，如 192.168.1.10' });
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

		// 3. Port Forward + UPnP
		const pfName = E('input', { class: 've-inp', placeholder: '名称' });
		const pfExt = E('input', { class: 've-inp', placeholder: '端口' });
		const pfIp = E('input', { class: 've-inp', placeholder: '内网 IP' });
		const upnpSel = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: dl.upnp_enabled === '1' ? 'selected' : null }, 'UPnP 开启'),
			E('option', { value: '0', selected: dl.upnp_enabled !== '1' ? 'selected' : null }, 'UPnP 关闭')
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

		return E('div', { class: 've-grid' }, [
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', { class: 've-title' }, 'DNS 设置'),
					E('span', { class: 've-badge ' + (d.dp_running === 1 ? 'ok' : '') }, d.dp_running === 1 ? 'dnsproxy 运行中' : '已停用')
				]),
				dualNet.node,
				E('div', { class: 've-warn-box' }, '当前状态：noresolv=' + (d.noresolv || '0') + ' · allservers=' + (d.allservers || '0') + '（启用加密 DNS 时会自动验证进程存活）'),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'DoH 上游'), dpUp]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'Bootstrap'), dpBoot]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'AAAA 过滤'), dpAaaa]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '并发竞速'), dpAlls]),
				E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '测速域名'), testDom]),
				E('div', { class: 've-actions' }, [saveDpBtn, testBtn]),
				testOut
			]),

			E('div', { class: 've-wrap' }, [
				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [E('div', { class: 've-title' }, '自定义 Hosts')]),
					E('div', { style: 'display:grid;grid-template-columns:1fr 1fr auto;gap:6px;margin-bottom:10px;' }, [hName, hIp, addHostBtn]),
					E('div', {}, hostRows)
				]),

				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [E('div', { class: 've-title' }, '端口转发与 UPnP')]),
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
					E('div', { style: 'display:flex;gap:8px;align-items:center;' }, [
						upnpSel,
						E('button', { class: 'btn cbi-button', click: () => callSetUpnp(upnpSel.value, '0').then(() => refresh()) }, '应用 UPnP'),
						E('button', { class: 'btn cbi-button', click: () => callSetUpnp(upnpSel.value, '1').then(() => refresh()) }, '清空映射')
					])
				])
			])
		]);
	},

	// -----------------------------------------------------------------------
	// Tab 4: 硬件与运维 (Wi-Fi速配 + 风扇温控&LED + 底部精简运维栏)
	// -----------------------------------------------------------------------
	renderHardwareTab: function (data, refresh) {
		const d = (data && data.daily) || {};
		const is24On = d.w24_disabled !== '1';

		// 1. Wi-Fi Quick Setup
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
		}, is24On ? '关闭 2.4G' : '开启 2.4G');

		const saveWifiBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				saveWifiBtn.disabled = true;
				return callSetWifi(d.w24_disabled || '0', w24Ssid.value, w24KeyF.inp.value, w5Dis.value, w5Ssid.value, w5KeyF.inp.value, w5Ch.value)
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已保存'), 'info'); return refresh(); })
					.finally(() => { saveWifiBtn.disabled = false; });
			}
		}, '保存并重载 Wi-Fi');

		// 2. Fan Control & LED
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
		}, d.led_on === 1 ? '关闭指示灯' : '开启指示灯');

		// 3. Bottom Compact Ops Bar: SSH-less Diag + Export UCI Backup
		const diagTarget = E('input', { class: 've-inp', value: '223.5.5.5', placeholder: '目标 IP/域名' });
		const logFilter = E('input', { class: 've-inp', value: '', placeholder: '日志过滤：passwall2 / dnsproxy / ua3f' });
		const diagOut = E('pre', { class: 've-pre' }, '选择下方操作开始诊断。');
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
					const hostSlug = ((data && data.summary && data.summary.router_hostname) || 'openwrt').replace(/[^a-zA-Z0-9._-]/g, '-');
					a.download = hostSlug + '-uci-backup-' + dt + '.txt';
					document.body.appendChild(a);
					a.click();
					a.remove();
					setTimeout(() => URL.revokeObjectURL(url), 1000);
					ui.addNotification(null, E('p', '配置备份已导出'), 'info');
				}).finally(() => { exportBtn.disabled = false; });
			}
		}, '导出配置备份');

		return E('div', { class: 've-wrap' }, [
			E('div', { class: 've-grid' }, [
				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [E('div', { class: 've-title' }, '无线网络 (Wi-Fi)')]),
					E('div', { class: 've-big-toggle' }, [
						E('div', {}, [
							E('strong', {}, '2.4G Wi-Fi'),
							E('div', { class: 've-sub' }, is24On ? '当前已开启 · ' + (d.w24_ssid || '') : '已关闭')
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
						E('div', { class: 've-title' }, '散热风扇与指示灯'),
						E('span', { class: 've-badge ok' }, (d.temp_c || '--') + '°C · ' + (d.fan_rpm || '0') + ' RPM · PWM ' + (d.fan_pwm || '0'))
					]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '风扇档位'), fanPreset]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '手动 PWM (0-255)'), fanManual]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '夜间静音'), fanNight]),
					E('div', { class: 've-actions' }, [saveFanBtn, ledBtn])
				])
			]),

			// Bottom Compact Ops Bar
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', {}, [
						E('div', { class: 've-title' }, '网络诊断与配置备份'),
						E('div', { class: 've-sub' }, 'Ping、DNS 查询、系统日志与核心配置导出')
					]),
					exportBtn
				]),
				E('div', { class: 've-grid' }, [
					E('div', { class: 've-row', style: 'margin-bottom:0;' }, [E('div', { class: 've-lbl' }, '诊断目标'), diagTarget]),
					E('div', { class: 've-row', style: 'margin-bottom:0;' }, [E('div', { class: 've-lbl' }, '日志过滤'), logFilter])
				]),
				E('div', { class: 've-actions' }, [
					mkDiagBtn('Ping', 'ping'),
					mkDiagBtn('DNS 解析', 'dns'),
					mkDiagBtn('系统日志', 'log'),
					E('button', { class: 'btn cbi-button', click: () => { diagTarget.value = '223.5.5.5'; } }, '填 223.5.5.5'),
					E('button', { class: 'btn cbi-button', click: () => { diagTarget.value = 'connect.rom.miui.com'; } }, '填 MIUI 204')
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
		const refresh = () => Promise.all([callOverview(), callPw2Panel(), callPw2Conns()]).then(res => {
			this.pw2Panel = res[1] || {};
			this.pw2Conns = res[2] || {};
			this.buildContent(res[0] || {}, container);
		});

		const tabDefs = [
			{ id: 'campus', label: '校园网防检测' },
			{ id: 'proxy', label: '代理与分流' },
			{ id: 'network', label: '网络与 DNS' },
			{ id: 'hardware', label: '硬件与运维' }
		];

		const tabBtns = tabDefs.map(t => E('button', {
			class: 've-tab' + (this.activeTab === t.id ? ' active' : ''),
			click: () => {
				if (t.id !== 'proxy') this.stopConnTimer();
				this.activeTab = t.id;
				if (window.history && window.history.replaceState) {
					window.history.replaceState(null, '', '#' + t.id);
				}
				this.buildContent(data, container);
			}
		}, t.label));

		let bodyNode;
		if (this.activeTab === 'campus') bodyNode = this.renderCampusTab(data, refresh);
		else if (this.activeTab === 'proxy') bodyNode = this.renderProxyTab(data, refresh);
		else if (this.activeTab === 'network') bodyNode = this.renderNetworkTab(data, refresh);
		else bodyNode = this.renderHardwareTab(data, refresh);

		const devStrip = '活跃 ' + (s.active_clients || 0) + ' / 在线 ' + (s.online_clients || 0) + ' (租约 ' + (s.dhcp_clients || 0) + ')';
		const memStrip = (s.mem_total_mb > 0) ? (s.mem_avail_mb + '/' + s.mem_total_mb + ' MB') : '--';
		const modeBadge = c.campus_mode === 'ua3f' ? '内核 + UA3F' : '原生内核';

		const root = E('div', { class: 've-wrap' }, [
			E('div', { class: 've-strip' }, [
				E('div', { class: 've-strip-items' }, [
					E('span', { class: 've-strip-kv' }, ['WAN ', E('strong', {}, s.wan_ip || '--')]),
					E('span', { class: 've-strip-kv' }, ['在线 ', E('strong', {}, fmtUptime(s.wan_uptime))]),
					E('span', { class: 've-strip-kv' }, ['设备 ', E('strong', {}, devStrip)]),
					E('span', { class: 've-strip-kv' }, ['温控 ', E('strong', {}, (dl.temp_c || '--') + '°C / ' + (dl.fan_rpm || '0') + ' RPM')]),
					E('span', { class: 've-strip-kv' }, ['可用内存 ', E('strong', {}, memStrip)]),
					E('span', { class: 've-badge ok' }, modeBadge),
					E('span', { class: 've-badge ' + (dn.pw_enabled === '1' ? 'ok' : (dn.dp_running === 1 ? 'ok' : '')) },
						dn.pw_enabled === '1' ? 'PassWall2' : (dn.dp_running === 1 ? 'Dnsproxy DoH' : '直连 DNS'))
				]),
				E('button', { class: 'btn cbi-button', click: () => refresh() }, '刷新')
			]),

			E('div', { class: 've-tabs' }, tabBtns),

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
