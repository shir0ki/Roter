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
			statusBadge.textContent = '已选：Dnsproxy 加密 DNS（需点保存生效）';
		} else if (pwOn) {
			statusBadge.className = 've-badge ok';
			statusBadge.textContent = '已选：PassWall2 科学代理（需点保存生效）';
		} else {
			statusBadge.className = 've-badge';
			statusBadge.textContent = '已选：双关（系统默认直连 DNS · 需点保存）';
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
		E('strong', {}, 'Dnsproxy（加密 DNS）'),
		E('div', { class: 've-sub' }, '本地 5453 DoH · 开启后自动拨关 PassWall2')
	]));
	cardDp.appendChild(swDp.lbl);

	cardPw.appendChild(E('div', {}, [
		E('strong', {}, 'PassWall2（科学代理）'),
		E('div', { class: 've-sub' }, 'Xray 分流代理 · 开启后自动拨关 Dnsproxy')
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
	lastHealthText: '点击「一键体检」测试网关 Ping、127.0.0.1 DNS、MIUI 204（防认证页劫持）与百度 HTTPS。',
	pw2Panel: null,
	pw2Conns: null,
	connFilter: 'all',
	connSearch: '',
	connAutoRefresh: false,
	connTimer: null,
	shuntGroup: 'DirectFront',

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
			E('option', { value: '1', selected: c.ua3f_bypass443 !== '0' ? 'selected' : null }, '放行 443 HTTPS（推荐，仅改 HTTP 80）'),
			E('option', { value: '0', selected: c.ua3f_bypass443 === '0' ? 'selected' : null }, '接管 443（易触发校园网风控）')
		]);

		const uaErrPre = E('pre', { class: 've-pre' }, '展开后点击按钮拉取最近 20 条 UA3F 报错/运行日志。');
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
				E('summary', {}, '查看 UA3F 最近 20 条报错/运行日志'),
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
		}, selMode === 'ua3f' ? '应用模式 B（内核 L3 + UA3F）' : '应用模式 A（仅原生内核，关闭 UA3F）');

		const cardA = E('button', { type: 'button', class: 've-mode-card' + (selMode === 'kernel' ? ' active' : '') }, [
			E('div', { class: 've-mode-title' }, [
				E('span', {}, '模式 A：原生内核防检测（极速推荐）'),
				E('span', { class: 've-badge ok' }, '零转发 · 首包秒开')
			]),
			E('div', { class: 've-mode-desc' }, '仅启用 fw4/nftables 内核三件套（TTL 64 + 清 SYN 时间戳 + 归零 IPID），自动关闭 UA3F，清爽无干扰。')
		]);
		const cardB = E('button', { type: 'button', class: 've-mode-card' + (selMode === 'ua3f' ? ' active' : '') }, [
			E('div', { class: 've-mode-title' }, [
				E('span', {}, '模式 B：原生内核 + UA 改写（满血防检测）'),
				E('span', { class: 've-badge ' + (c.ua3f_running === 1 ? 'ok' : 'warn') }, c.ua3f_running === 1 ? 'UA3F 运行中' : '按需启用')
			]),
			E('div', { class: 've-mode-desc' }, '内核三件套 + 启动 UA3F（默认开启 443 HTTPS 放行），仅在需要深度 HTTP UA 改写时展开。')
		]);

		const setModeUi = (m) => {
			selMode = m;
			cardA.className = 've-mode-card' + (m === 'kernel' ? ' active' : '');
			cardB.className = 've-mode-card' + (m === 'ua3f' ? ' active' : '');
			ua3fBox.style.display = (m === 'ua3f') ? '' : 'none';
			saveCampusBtn.textContent = (m === 'ua3f') ? '应用模式 B（内核 L3 + UA3F）' : '应用模式 A（仅原生内核，关闭 UA3F）';
		};
		cardA.addEventListener('click', () => setModeUi('kernel'));
		cardB.addEventListener('click', () => setModeUi('ua3f'));

		// Emergency Health + WAN Reconnect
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

		// Watchdog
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

		const wdBadgeCls = c.wd_mode === 'missing' ? '' : (wdOn ? 'ok' : 'warn');
		const wdBadgeTxt = c.wd_mode === 'missing' ? '未检测到看门狗' : (wdOn ? ('运行中 · ' + c.wd_mode) : '已暂停');

		// Collapsed Advanced Low-Level Spoofing (<details>)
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
		const wanMac = E('input', { class: 've-inp', value: c.wan_mac || '', placeholder: '例如 AA:BB:CC:DD:EE:FF' });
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
		}, '保存 WAN 伪装 (ifup wan)');

		return E('div', { class: 've-wrap' }, [
			// Section 1: Dual-Mode Anti-Detection
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', {}, [
						E('div', { class: 've-title' }, '校园网防检测模式'),
						E('div', { class: 've-sub' }, '直写 /etc/nftables.d/90-campus-ttl.nft（跳过 UA3F 内置 L3，避免缺 kmod-nft-queue 崩溃）')
					]),
					E('span', { class: 've-badge ok' }, c.campus_mode === 'ua3f' ? '当前：模式 B (+UA3F)' : '当前：模式 A (原生极速)')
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
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '累计触发重连'), E('div', { class: 've-mono' }, String(c.wd_reconn_cnt || 0) + ' 次 (ACTION:)')]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '最近一次记录'), E('div', { class: 've-mono', style: 'word-break:break-all;' }, c.wd_last_event || '暂无黑洞记录')]),
					E('div', { class: 've-actions', style: 'margin-top:6px;' }, [wdToggleBtn]),
					E('details', { class: 've-details-sm' }, [
						E('summary', {}, '查看 /tmp/campus-watchdog.log'),
						wdLogBtn,
						wdLogPre
					])
				])
			]),

			// Section 3: Collapsed Low-Level Spoofing (<details>)
			E('details', { class: 've-details' }, [
				E('summary', {}, '高级底层伪装（MTK HNAT / FullCone / WAN MAC 克隆 / Hostname / DHCP ClientID） · 当前 HNAT: ' + (c.hnat_hook || 'unknown') + ' · ClientID: ' + cidVal),
				E('div', { class: 've-details-inner ve-grid' }, [
					E('div', {}, [
						E('div', { class: 've-warn-box' }, '校园网开启 MTK HNAT 可能导致 1–2 分钟断网检测；保存同步持久化 mtkhnat.global.enable。'),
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

		// 2. MTK 3-in-1 Real Device Table + PassWall2 Per-Device ACL
		const devRows = devices.length ? devices.map(dev => {
			const modeSel = E('select', { class: 've-sel', style: 'width:auto;min-width:104px;' }, [
				E('option', { value: 'default', selected: dev.mode === 'default' ? 'selected' : null }, '跟随默认'),
				E('option', { value: 'direct', selected: dev.mode === 'direct' ? 'selected' : null }, '强制直连'),
				E('option', { value: 'proxy', selected: dev.mode === 'proxy' ? 'selected' : null }, '指定代理')
			]);
			const nOpts = [E('option', { value: 'default', selected: dev.node === 'default' ? 'selected' : null }, '全局默认节点')];
			nodes.forEach(n => nOpts.push(E('option', { value: n.id, selected: dev.node === n.id ? 'selected' : null }, n.remarks || n.id)));
			const nodeSel = E('select', { class: 've-sel', style: 'width:auto;max-width:145px;' }, nOpts);
			const tcpChk = E('input', { type: 'checkbox', checked: dev.tcp_on ? 'checked' : null });
			const udpChk = E('input', { type: 'checkbox', checked: dev.udp_on ? 'checked' : null });

			const applyBtn = E('button', {
				class: 'btn cbi-button cbi-button-apply',
				click: () => {
					applyBtn.disabled = true;
					return callSetPw2Acl(
						dev.rule_id || '',
						dev.remarks || dev.hostname || dev.ip,
						dev.ip || dev.mac || '',
						modeSel.value,
						nodeSel.value,
						tcpChk.checked ? '1' : '0',
						udpChk.checked ? '1' : '0'
					).then(r => { ui.addNotification(null, E('p', (r && r.message) || '已保存'), 'info'); return refresh(); })
						.finally(() => { applyBtn.disabled = false; });
				}
			}, '应用');

			const stCls = dev.state === 'active' ? 'ok' : (dev.state === 'stale' ? 'warn' : '');
			const stLbl = dev.state === 'active' ? '实时活跃' : (dev.state === 'stale' ? '休眠' : '离线规则');
			const wifiMeta = dev.wifi_band
				? (dev.wifi_band + (dev.wifi_freq ? ' ' + dev.wifi_freq + 'MHz' : '') + (dev.wifi_mlo ? ' · MLO' : '') + ' · ↓' + fmtBytes(dev.rx_bytes) + ' ↑' + fmtBytes(dev.tx_bytes))
				: '';

			return E('div', { class: 've-dev-row' }, [
				E('div', {}, [
					E('div', { style: 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;' }, [
						E('strong', {}, dev.remarks || dev.hostname || '--'),
						E('span', { class: 've-badge ' + stCls }, stLbl),
						dev.wifi_band ? E('span', { class: 've-badge info' }, dev.wifi_band + (dev.wifi_mlo ? ' MLO' : '')) : ''
					]),
					E('div', { class: 've-sub ve-mono' }, (dev.ip || '--') + (dev.mac ? ' · ' + dev.mac : '')),
					wifiMeta ? E('div', { class: 've-sub ve-mono' }, wifiMeta) : ''
				]),
				E('div', { class: 've-dev-ctrl' }, [
					modeSel,
					nodeSel,
					E('label', { class: 've-lbl', style: 'display:inline-flex;align-items:center;gap:3px;cursor:pointer;' }, [tcpChk, 'TCP']),
					E('label', { class: 've-lbl', style: 'display:inline-flex;align-items:center;gap:3px;cursor:pointer;' }, [udpChk, 'UDP']),
					applyBtn
				])
			]);
		}) : [E('div', { class: 've-sub' }, '暂无活跃设备或 PassWall2 ACL 规则')];

		// 3. Domain Shunt Rules
		const quickDom = E('input', { class: 've-inp', placeholder: '输入域名（自动补 domain: 前缀并去重），如 openai.com' });
		const addDirectBtn = E('button', {
			class: 'btn cbi-button',
			click: () => {
				if (!quickDom.value.trim()) return;
				addDirectBtn.disabled = true;
				return callSetPw2Shunt('DirectFront', 'add', quickDom.value.trim())
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已加入 DirectFront'), 'info'); return refresh(); })
					.finally(() => { addDirectBtn.disabled = false; });
			}
		}, '强制直连 (DirectFront)');
		const addProxyBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				if (!quickDom.value.trim()) return;
				addProxyBtn.disabled = true;
				return callSetPw2Shunt('ProxyFront', 'add', quickDom.value.trim())
					.then(r => { ui.addNotification(null, E('p', (r && r.message) || '已加入 ProxyFront'), 'info'); return refresh(); })
					.finally(() => { addProxyBtn.disabled = false; });
			}
		}, '强制代理 (ProxyFront)');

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
						logOn ? '暂无匹配的连接日志（可点击刷新或开启 3 秒自动刷新）' : '尚未开启 Xray 访问日志，请先点击上方「开启 Xray 访问日志」按钮')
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
		}, logOn ? '关闭 Xray 日志（省内存）' : '开启 Xray 访问日志');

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
			// 1. Dual Engine Toggles & PassWall2 Node
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', {}, [
						E('div', { class: 've-title' }, '代理与加密 DNS 总开关（双独立互斥 · 需点保存）'),
						E('div', { class: 've-sub' }, '拨开其一自动拨关另一项；可同时关闭恢复系统默认直连 DNS')
					]),
					E('span', { class: 've-badge ' + (d.pw_enabled === '1' ? 'ok' : '') }, d.pw_enabled === '1' ? 'PassWall2 运行中' : (d.dp_running === 1 ? 'Dnsproxy 运行中' : '双关直连'))
				]),
				dualProxy.node,
				E('div', { class: 've-row', style: 'margin-bottom:0;' }, [E('div', { class: 've-lbl' }, 'PassWall2 全局节点'), pwNode]),
				E('div', { class: 've-actions' }, [savePwBtn])
			]),

			// 2 & 3. MTK 3-in-1 Device Table + Domain Shunt Rules
			E('div', { class: 've-grid' }, [
				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [
						E('div', {}, [
							E('div', { class: 've-title' }, 'MTK 真实设备表 & 每台设备分流策略'),
							E('div', { class: 've-sub' }, '融合 ip neigh + dhcp.leases + hostapd（支持 Wi-Fi 7 MLO 双 MAC 匹配）')
						]),
						E('span', { class: 've-badge ok' }, devSummary)
					]),
					E('div', { style: 'max-height:400px;overflow-y:auto;' }, devRows)
				]),

				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [
						E('div', {}, [
							E('div', { class: 've-title' }, '域名快捷分流 (Shunt Rules)'),
							E('div', { class: 've-sub' }, '直写 DirectFront / ProxyFront / DirectGame / ProxyGame 的 domain_list')
						]),
						groupSel
					]),
					E('div', { style: 'margin-bottom:8px;' }, quickDom),
					E('div', { class: 've-actions', style: 'margin-top:0;margin-bottom:10px;' }, [addDirectBtn, addProxyBtn, addToCurBtn]),
					E('div', { class: 've-shunt-list' }, shuntRows)
				])
			]),

			// 4. Live Clash-Style Connection Stream
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', {}, [
						E('div', { class: 've-title' }, '类 Clash 实时连接流 (Xray 日志解析)'),
						E('div', { class: 've-sub' }, '解析最近 100 条 Xray 访问日志 · 自动反查 DHCP 设备名 · 一键拉直连/拉代理')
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
		const testOut = E('pre', { class: 've-pre' }, '点击「一键 DNS 测速」验证本地 127.0.0.1 解析耗时与结果。');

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
		}, '一键 DNS 测速');

		// 2. Custom Hosts
		const hName = E('input', { class: 've-inp', placeholder: '域名，如 nas.home' });
		const hIp = E('input', { class: 've-inp', placeholder: 'IP，如 192.168.8.10' });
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
					E('div', { class: 've-title' }, 'Dnsproxy + Dnsmasq 联动（防断网保护）'),
					E('span', { class: 've-badge ' + (d.dp_running === 1 ? 'ok' : '') }, d.dp_running === 1 ? 'dnsproxy 运行中' : '已停用')
				]),
				dualNet.node,
				E('div', { class: 've-warn-box' }, '开启后会先验证 dnsproxy 进程存活再切 dnsmasq noresolv=1（当前 noresolv=' + (d.noresolv || '0') + ' · allservers=' + (d.allservers || '0') + '）。'),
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
					E('div', { class: 've-head' }, [E('div', { class: 've-title' }, '自定义 Hosts (Dnsmasq)')]),
					E('div', { style: 'display:grid;grid-template-columns:1fr 1fr auto;gap:6px;margin-bottom:10px;' }, [hName, hIp, addHostBtn]),
					E('div', {}, hostRows)
				]),

				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [E('div', { class: 've-title' }, '端口转发 & UPnP')]),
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
		}, d.led_on === 1 ? '熄灭指示灯 (宿舍关灯)' : '点亮指示灯 (blue:status)');

		// 3. Bottom Compact Ops Bar: SSH-less Diag + Export UCI Backup
		const diagTarget = E('input', { class: 've-inp', value: '223.5.5.5', placeholder: '目标 IP/域名' });
		const logFilter = E('input', { class: 've-inp', value: '', placeholder: '日志过滤：passwall2 / dnsproxy / ua3f' });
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
					ui.addNotification(null, E('p', '已导出 7 份关键 UCI 配置备份文件（含 passwall2）'), 'info');
				}).finally(() => { exportBtn.disabled = false; });
			}
		}, '导出 UCI 备份 (.txt)');

		return E('div', { class: 've-wrap' }, [
			E('div', { class: 've-grid' }, [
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
			]),

			// Bottom Compact Ops Bar
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', {}, [
						E('div', { class: 've-title' }, '精简运维栏（免 SSH 诊断 & UCI 备份）'),
						E('div', { class: 've-sub' }, '快速 Ping / DNS / 系统日志排障，或一键导出 7 份核心 UCI 配置')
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
		const modeBadge = c.campus_mode === 'ua3f' ? '满血 +UA3F' : '原生极速 L3';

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
				E('button', { class: 'btn cbi-button', click: () => refresh() }, '刷新状态')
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
