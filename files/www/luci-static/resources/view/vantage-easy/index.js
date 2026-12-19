'use strict';
'require view';
'require rpc';
'require ui';

const VE_VERSION = 'v6.5';

const callOverview = rpc.declare({ object: 'vantage.easy', method: 'overview', expect: {} });
const callPw2Panel = rpc.declare({ object: 'vantage.easy', method: 'pw2_panel', expect: {} });
const callPw2Conns = rpc.declare({ object: 'vantage.easy', method: 'pw2_conns', expect: {} });
const callSetPw2Acl = rpc.declare({
	object: 'vantage.easy', method: 'set_pw2_acl',
	params: ['rule_id', 'remarks', 'source', 'mode', 'node', 'tcp_on', 'udp_on', 'temp_min'],
	expect: {}
});
const callSetDeviceRemark = rpc.declare({
	object: 'vantage.easy', method: 'set_device_remark',
	params: ['mac', 'remark'],
	expect: {}
});
const callSetCampusBypass = rpc.declare({
	object: 'vantage.easy', method: 'set_campus_bypass',
	params: ['bypass_ipv6', 'bypass_ntp', 'bypass_dns', 'pcdn_udp', 'pcdn_dns', 'nat4'],
	expect: {}
});
const callSetPw2Policy = rpc.declare({
	object: 'vantage.easy', method: 'set_pw2_policy',
	params: ['policy'],
	expect: {}
});
const callPw2CheckNet = rpc.declare({ object: 'vantage.easy', method: 'pw2_check_net', expect: {} });
const callPw2GuardStatus = rpc.declare({ object: 'vantage.easy', method: 'pw2_guard_status', expect: {} });
const callSetPw2Merlin = rpc.declare({
	object: 'vantage.easy', method: 'set_pw2_merlin',
	params: ['enabled', 'mode', 'node'],
	expect: {}
});
const callPw2Capture60s = rpc.declare({
	object: 'vantage.easy', method: 'pw2_capture_60s',
	params: ['action'],
	expect: {}
});
const callSetPw2Shunt = rpc.declare({
	object: 'vantage.easy', method: 'set_pw2_shunt',
	params: ['group', 'action', 'domain'],
	expect: {}
});
const callSetPw2Log = rpc.declare({ object: 'vantage.easy', method: 'set_pw2_log', params: ['enabled'], expect: {} });
const callHealth = rpc.declare({ object: 'vantage.easy', method: 'campus_health', expect: {} });
const callCampusP0fProbe = rpc.declare({ object: 'vantage.easy', method: 'campus_p0f_probe', params: ['duration', 'iface'], expect: {} });
const callBandixUsage = rpc.declare({ object: 'vantage.easy', method: 'bandix_usage', params: ['range'], expect: {} });
const callWanReconnect = rpc.declare({ object: 'vantage.easy', method: 'wan_reconnect', params: ['iface'], expect: {} });
const callSetCampusEnv = rpc.declare({ object: 'vantage.easy', method: 'set_campus_env', params: ['enabled'], expect: {} });
const callSetCampus = rpc.declare({
	object: 'vantage.easy', method: 'set_campus',
	params: ['campus_mode', 'ua3f_mode', 'ua3f_ua', 'ua3f_bypass443', 'nft_ttl', 'nft_tcpts', 'nft_ipid'],
	expect: {}
});
const callSetWatchdog = rpc.declare({ object: 'vantage.easy', method: 'set_watchdog', params: ['enabled'], expect: {} });
const callSetNat = rpc.declare({ object: 'vantage.easy', method: 'set_nat', params: ['hnat_enabled', 'flow_sw', 'fullcone'], expect: {} });
const callSetMac = rpc.declare({ object: 'vantage.easy', method: 'set_mac_clone', params: ['iface', 'wan_mac', 'wan_hostname', 'wan_sendcid'], expect: {} });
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
	params: ['w24_disabled', 'w24_ssid', 'w24_key', 'w5_disabled', 'w5_ssid', 'w5_key', 'w5_channel', 'w5b_disabled', 'w5b_ssid', 'w5b_key'],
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
	if (!document.getElementById('ve-style-link')) {
		const link = document.createElement('link');
		link.id = 've-style-link';
		link.rel = 'stylesheet';
		link.href = L.resource('vantage-easy/easy.css') + '?v=' + VE_VERSION;
		document.head.appendChild(link);
	}
}

/* Safe DOM helpers: force LuCI E() to use createTextNode() instead of innerHTML */
function T(v) {
	return [String(v == null ? '' : v)];
}

function clearEl(el) {
	if (!el) return;
	while (el.firstChild) el.removeChild(el.firstChild);
}

function fmtUptime(sec, isUp) {
	const s = parseInt(sec, 10) || 0;
	if (s <= 0) return isUp ? '刚刚上线' : '离线';
	const d = Math.floor(s / 86400);
	const h = Math.floor((s % 86400) / 3600);
	const m = Math.floor((s % 3600) / 60);
	const r = s % 60;
	if (d > 0) return d + '天' + h + '小时' + m + '分';
	if (h > 0) return h + '小时' + m + '分';
	if (m > 0) return m + '分' + r + '秒';
	return r + '秒';
}

function fmtBytes(b) {
	const n = Number(b) || 0;
	if (n <= 0) return '0 B';
	if (n < 1024) return n + ' B';
	if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
	if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
	return (n / 1073741824).toFixed(2) + ' GB';
}



function fmtRate(bps) {
	const v = Number(bps) || 0;
	if (v < 1024) return Math.round(v) + ' B/s';
	if (v < 1048576) return (v / 1024).toFixed(1) + ' KB/s';
	if (v < 1073741824) return (v / 1048576).toFixed(2) + ' MB/s';
	return (v / 1073741824).toFixed(2) + ' GB/s';
}

function extractRootDomain(host) {
	const h = String(host || '').trim().toLowerCase().replace(/^domain:/, '');
	if (!h || /^[0-9.]+$/.test(h) || h.indexOf(':') >= 0) return '';
	const parts = h.split('.').filter(Boolean);
	if (parts.length <= 2) return h;
	const twoPart = ['com.cn', 'net.cn', 'org.cn', 'gov.cn', 'edu.cn', 'co.jp', 'co.uk', 'com.hk', 'com.tw', 'com.au', 'co.kr'];
	const tail2 = parts.slice(-2).join('.');
	if (twoPart.includes(tail2) && parts.length >= 3) return parts.slice(-3).join('.');
	return tail2;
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

	const statusBadge = E('span', { class: 've-badge' }, '');
	const cardDp = E('div', { class: 've-toggle-card' });
	const cardPw = E('div', { class: 've-toggle-card' });

	let swDp, swPw;

	const syncUi = () => {
		swDp.inp.checked = dpOn;
		swPw.inp.checked = pwOn;
		cardDp.className = 've-toggle-card' + (dpOn ? ' on' : '');
		cardPw.className = 've-toggle-card' + (pwOn ? ' on' : '');
		if (dpOn && pwOn) {
			statusBadge.className = 've-badge ok';
			statusBadge.textContent = '待生效：DoH (8网段) + PassWall2 (9网段) 并存';
		} else if (dpOn) {
			statusBadge.className = 've-badge ok';
			statusBadge.textContent = '待生效：加密 DNS (Dnsproxy)';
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
		syncUi();
	});
	swPw = makeToggleSwitch(pwOn, (val) => {
		pwOn = val;
		syncUi();
	});

	cardDp.appendChild(E('div', {}, [
		E('strong', {}, '加密 DNS (Dnsproxy #5453)'),
		E('div', { class: 've-sub' }, '8 网段直连 DoH，可与 PassWall2 并存')
	]));
	cardDp.appendChild(swDp.lbl);

	cardPw.appendChild(E('div', {}, [
		E('strong', {}, '代理加速 (PassWall2)'),
		E('div', { class: 've-sub' }, '9 网段独立分流，不抢占 8 网段')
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
	const inp = E('input', { class: 've-inp', type: 'password', value: val || '', placeholder: placeholder || '', autocomplete: 'new-password', 'data-lpignore': 'true' });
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
	ovAutoRefresh: true,
	_ovTimer: null,
	_ovInFlight: false,
	_lastData: null,
	_liveRefs: null,
	_visBound: false,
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
		if (this.connTimer) { clearInterval(this.connTimer); this.connTimer = null; }
		if (this._capPollTimer) { clearInterval(this._capPollTimer); this._capPollTimer = null; }
		if (this._bandixTimer) { clearInterval(this._bandixTimer); this._bandixTimer = null; }
	},

	stopAllTimers: function () {
		this.stopConnTimer();
		if (this._ovTimer) { clearInterval(this._ovTimer); this._ovTimer = null; }
	},

	applyOverviewPatch: function (d) {
		if (!d || typeof d !== 'object') return;
		this._lastData = d;
		const r = this._liveRefs || {};
		const s = d.summary || {};
		const c = d.campus || {};
		const dn = d.dns || {};
		const dl = d.daily || {};

		if (r.wanIp) r.wanIp.textContent = s.wan_ip || '--';
		if (r.wan2Ip) r.wan2Ip.textContent = s.wan2_ip || '--';
		if (r.wanUptime) r.wanUptime.textContent = fmtUptime(s.wan_uptime, s.wan_up === 1);
		if (r.devStrip) r.devStrip.textContent = '活跃 ' + (s.active_clients || 0) + ' / 在线 ' + (s.online_clients || 0) + ' (租约 ' + (s.dhcp_clients || 0) + ')';
		if (r.tempFan) r.tempFan.textContent = (dl.temp_c || '--') + '°C / ' + (dl.fan_rpm || '0') + ' RPM';
		if (r.memStrip) r.memStrip.textContent = (s.mem_total_mb > 0) ? (s.mem_avail_mb + '/' + s.mem_total_mb + ' MB') : '--';
		if (r.verBadge) r.verBadge.textContent = (s.ve_version && s.ve_version !== VE_VERSION) ? (VE_VERSION + '/' + s.ve_version) : VE_VERSION;
		if (r.modeBadge) r.modeBadge.textContent = c.campus_mode === 'ua3f' ? '内核 + UA3F' : '原生内核';
		if (r.dnsBadge) {
			const hasDp = dn.dp_running === 1 || dn.dp_enabled === '1';
			const hasPw = dn.pw_enabled === '1';
			r.dnsBadge.className = 've-badge ' + ((hasDp || hasPw) ? 'ok' : '');
			r.dnsBadge.textContent = (hasDp && hasPw) ? 'DoH + PW2' : (hasPw ? 'PassWall2' : (hasDp ? 'Dnsproxy DoH' : '直连 DNS'));
		}

		// Tab 1 in-place live updates
		const hnatOn = c.hnat_hook === 'enabled' || c.mtkhnat_enable === '1';
		if (r.cStatusBadge) {
			r.cStatusBadge.className = 've-badge ' + (hnatOn ? 'err' : 'ok');
			r.cStatusBadge.textContent = hnatOn ? '异常' : '正常';
		}
		if (r.cTtlTotal) r.cTtlTotal.textContent = String((Number(c.ttl_in_pkts) || 0) + (Number(c.ttl_out_pkts) || 0)) + ' 包';
		if (r.cHnatVal) r.cHnatVal.textContent = hnatOn ? '已开启' : '已关闭';
		if (r.cWanUpVal) r.cWanUpVal.textContent = fmtUptime(s.wan_uptime, s.wan_up === 1);
		if (r.cSubTtl) r.cSubTtl.textContent = '入 ' + (c.ttl_in_pkts || '0') + ' / 出 ' + (c.ttl_out_pkts || '0');
		if (r.cSubTs) r.cSubTs.textContent = (c.tcpts_pkts || '0') + ' 包';
		if (r.cSubIpid) r.cSubIpid.textContent = (c.ipid_pkts || '0') + ' 包';
		if (r.cSubV6) r.cSubV6.textContent = (c.bypass_ipv6_pkts || '0') + ' 包';
		if (r.cSubNtp) r.cSubNtp.textContent = (c.bypass_ntp_pkts || '0') + ' 包';
		if (r.cSubDns) r.cSubDns.textContent = (c.bypass_dns_pkts || '0') + ' 包';
		if (r.cSubPcdnUdp) r.cSubPcdnUdp.textContent = (c.pcdn_udp_pkts || '0') + ' 包已拦截';
		if (r.cSubPcdnDns) r.cSubPcdnDns.textContent = (c.pcdn_dns === 1) ? ('已屏蔽 ' + (c.pcdn_dns_cnt || 0) + ' 域') : 'NXDOMAIN 规则';
		if (r.cSubNat4) r.cSubNat4.textContent = (c.nat4 === 1) ? ((c.nat4_pkts || '0') + ' 包随机端口') : '当前 NAT3 默认';
		if (r.cWdBadge) {
			const wdOn = c.wd_enabled === 1;
			r.cWdBadge.className = 've-badge ' + (c.wd_mode === 'missing' ? '' : (wdOn ? 'ok' : 'warn'));
			r.cWdBadge.textContent = c.wd_mode === 'missing' ? '未安装' : (wdOn ? '运行中' : '已暂停');
		}
		if (r.cWanIpSub) r.cWanIpSub.textContent = s.wan_ip || '--';

		// Tab 2 in-place live updates
		if (r.pSysUpSub) r.pSysUpSub.textContent = (s.lan_ip || '--') + ' · 已运行 ' + fmtUptime(s.sys_uptime || s.wan_uptime, true);
		if (r.pDevCntBadge) r.pDevCntBadge.textContent = (s.active_clients || 0) + ' / ' + (s.online_clients || 0) + ' 台';
		if (Array.isArray(r.pTempBadges)) {
			const nowSec = Math.floor(Date.now() / 1000);
			r.pTempBadges.forEach(item => {
				const rem = Math.ceil((item.until - nowSec) / 60);
				if (rem <= 0) item.el.style.display = 'none';
				else item.el.textContent = '临时全局 剩 ' + rem + 'm';
			});
		}

		// Tab 3 in-place live updates
		if (r.nDpBadge) {
			r.nDpBadge.className = 've-badge ' + (dn.dp_running === 1 ? 'ok' : '');
			r.nDpBadge.textContent = dn.dp_running === 1 ? 'dnsproxy 运行中' : '已停用';
		}

		// Tab 4 in-place live updates
		if (r.hFanBadge) r.hFanBadge.textContent = (dl.temp_c || '--') + '°C · ' + (dl.fan_rpm || '0') + ' RPM · PWM ' + (dl.fan_pwm || '0');
	},

	pollOverviewOnce: function () {
		if (!this.ovAutoRefresh || this._ovInFlight) return;
		if (typeof document !== 'undefined' && document.hidden) return;
		this._ovInFlight = true;
		return callOverview().then(d => {
			if (d) this.applyOverviewPatch(d);
		}).catch(() => {}).finally(() => {
			this._ovInFlight = false;
		});
	},

	ensureOverviewPoller: function () {
		if (!this._ovTimer) {
			this._ovTimer = setInterval(() => this.pollOverviewOnce(), 5000);
		}
		if (!this._visBound && typeof document !== 'undefined' && document.addEventListener) {
			this._visBound = true;
			document.addEventListener('visibilitychange', () => {
				if (!document.hidden && this.ovAutoRefresh) this.pollOverviewOnce();
			});
			if (typeof window !== 'undefined' && window.addEventListener) {
				window.addEventListener('pagehide', () => this.stopAllTimers());
			}
		}
	},

	// -----------------------------------------------------------------------
	// Tab 1: 校园网防检测 (双模式隔离 + 急救 & 看门狗 + 折叠底层伪装)
	// -----------------------------------------------------------------------
	renderCampusTab: function (data, refresh) {
		const s = (data && data.summary) || {};
		const c = (data && data.campus) || {};
		const hnatOn = c.hnat_hook === 'enabled' || c.mtkhnat_enable === '1';

		let selMode = (c.campus_mode === 'ua3f' || c.ua3f_running === 1) ? 'ua3f' : 'kernel';
		let ttlOn = c.nft_ttl === 1;
		let tsOn = c.nft_tcpts === 1;
		let ipidOn = c.nft_ipid === 1;
		let v6On = c.bypass_ipv6 === 1;
		let ntpOn = c.bypass_ntp === 1;
		let dnsOn = c.bypass_dns === 1;
		let pcdnUdpOn = c.pcdn_udp === 1;
		let pcdnDnsOn = c.pcdn_dns === 1;
		let nat4On = c.nat4 === 1;

		const lr = this._liveRefs || (this._liveRefs = {});
		const mkTrioChip = (title, subTxt, initOn, onChange, refKey) => {
			const sw = makeToggleSwitch(initOn, (chk) => {
				onChange(chk);
				chip.className = 've-g-tchip' + (chk ? ' on' : '');
			});
			const subEl = E('div', { class: 've-sub' }, subTxt);
			if (refKey) lr[refKey] = subEl;
			const chip = E('div', { class: 've-g-tchip' + (initOn ? ' on' : '') }, [
				E('div', {}, [
					E('div', { style: 'font-size:13px;font-weight:600;' }, title),
					subEl
				]),
				sw.lbl
			]);
			return chip;
		};

		const ttlTotal = (Number(c.ttl_in_pkts) || 0) + (Number(c.ttl_out_pkts) || 0);
		const chipTtl = mkTrioChip('TTL 双向 64', '入 ' + (c.ttl_in_pkts || '0') + ' / 出 ' + (c.ttl_out_pkts || '0'), ttlOn, v => { ttlOn = v; }, 'cSubTtl');
		const chipTs = mkTrioChip('清 TCP 时间戳', (c.tcpts_pkts || '0') + ' 包', tsOn, v => { tsOn = v; }, 'cSubTs');
		const chipIpid = mkTrioChip('归零 IPID', (c.ipid_pkts || '0') + ' 包', ipidOn, v => { ipidOn = v; }, 'cSubIpid');
		const chipV6 = mkTrioChip('屏蔽 IPv6 外泄', (c.bypass_ipv6_pkts || '0') + ' 包', v6On, v => { v6On = v; }, 'cSubV6');
		const chipNtp = mkTrioChip('劫持局域网 NTP', (c.bypass_ntp_pkts || '0') + ' 包', ntpOn, v => { ntpOn = v; }, 'cSubNtp');
		const chipDns = mkTrioChip('收敛 DNS / 禁 853', (c.bypass_dns_pkts || '0') + ' 包', dnsOn, v => { dnsOn = v; }, 'cSubDns');
		const chipPcdnUdp = mkTrioChip('压制 PCDN 打洞', (c.pcdn_udp_pkts || '0') + ' 包已拦截', pcdnUdpOn, v => { pcdnUdpOn = v; }, 'cSubPcdnUdp');
		const chipPcdnDns = mkTrioChip('拦截 PCDN / 探针域', pcdnDnsOn ? ('已屏蔽 ' + (c.pcdn_dns_cnt || 0) + ' 域') : 'NXDOMAIN 规则', pcdnDnsOn, v => { pcdnDnsOn = v; }, 'cSubPcdnDns');
		const chipNat4 = mkTrioChip('NAT4 对称模式', nat4On ? ((c.nat4_pkts || '0') + ' 包随机端口') : '当前 NAT3 默认', nat4On, v => { nat4On = v; }, 'cSubNat4');

		const uaMode = E('select', { class: 've-sel' }, [
			E('option', { value: 'TPROXY', selected: c.ua3f_mode === 'TPROXY' ? 'selected' : null }, 'TPROXY'),
			E('option', { value: 'NFQUEUE', selected: c.ua3f_mode === 'NFQUEUE' ? 'selected' : null }, 'NFQUEUE'),
			E('option', { value: 'REDIRECT', selected: c.ua3f_mode === 'REDIRECT' ? 'selected' : null }, 'REDIRECT')
		]);
		const uaStr = E('input', { class: 've-inp', value: c.ua3f_ua || 'FFF' });
		const ua443 = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: c.ua3f_bypass443 !== '0' ? 'selected' : null }, '放行 443（推荐）'),
			E('option', { value: '0', selected: c.ua3f_bypass443 === '0' ? 'selected' : null }, '接管 443')
		]);

		const uaErrPre = E('pre', { class: 've-pre' }, '点击「刷新」加载日志');
		const uaErrBtn = E('button', {
			class: 'btn cbi-button',
			style: 'margin-top:6px;',
			click: () => {
				uaErrBtn.disabled = true;
				uaErrPre.textContent = '拉取中...';
				return callDiag('ua3f_err', '', '').then(r => { uaErrPre.textContent = (r && r.output) || '(无记录)'; })
					.finally(() => { uaErrBtn.disabled = false; });
			}
		}, '刷新');

		const ua3fBox = E('div', {
			class: 've-ua3f-box',
			style: selMode === 'ua3f' ? 'margin-top:10px;' : 'display:none;margin-top:10px;'
		}, [
			E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '443 HTTPS'), ua443]),
			E('div', { class: 've-row' }, [
				E('div', { class: 've-lbl' }, '模式 / UA'),
				E('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:6px;' }, [uaMode, uaStr])
			]),
			E('div', { class: 've-warn-box', style: 'margin-top:6px;' }, '注：9 网段 (br-lan2) 因单进程 SO_MARK 路由隔离已旁路 UA3F（其余 L3/DNS/NTP/IPv6/PCDN/NAT4 规则正常生效）。'),
			E('details', { class: 've-details-sm' }, [
				E('summary', {}, 'UA3F 日志'),
				uaErrBtn,
				uaErrPre
			])
		]);

		const saveCampusBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				saveCampusBtn.disabled = true;
				return Promise.all([
					callSetCampus(
						selMode,
						uaMode.value,
						uaStr.value,
						ua443.value,
						ttlOn ? '1' : '0',
						tsOn ? '1' : '0',
						ipidOn ? '1' : '0'
					),
					callSetCampusBypass(
						v6On ? '1' : '0',
						ntpOn ? '1' : '0',
						dnsOn ? '1' : '0',
						pcdnUdpOn ? '1' : '0',
						pcdnDnsOn ? '1' : '0',
						nat4On ? '1' : '0'
					)
				]).then(([r1, r2]) => {
					const msg = (r1 && r1.ok === false) ? r1.message : ((r2 && r2.ok === false) ? r2.message : '防共享与旁路防泄漏规则已保存');
					ui.addNotification(null, E('p', {}, T(msg)), (r1 && r1.ok === false) || (r2 && r2.ok === false) ? 'error' : 'info');
					return refresh();
				}).finally(() => { saveCampusBtn.disabled = false; });
			}
		}, '保存');

		const modeBadge = E('span', { class: 've-badge info' }, selMode === 'ua3f' ? '内核 + UA3F' : '原生内核');
		const cardA = E('button', { type: 'button', class: 've-mode-card' + (selMode === 'kernel' ? ' active' : '') }, [
			E('div', { class: 've-mode-title' }, [E('span', {}, '原生内核'), E('span', { class: 've-badge ok' }, '推荐')]),
			E('div', { class: 've-mode-desc' }, 'TTL 64 · 清时间戳 · 归零 IPID，关 UA3F')
		]);
		const cardB = E('button', { type: 'button', class: 've-mode-card' + (selMode === 'ua3f' ? ' active' : '') }, [
			E('div', { class: 've-mode-title' }, [
				E('span', {}, '内核 + UA3F'),
				E('span', { class: 've-badge ' + (c.ua3f_running === 1 ? 'ok' : 'warn') }, c.ua3f_running === 1 ? '运行中' : '强防护')
			]),
			E('div', { class: 've-mode-desc' }, '额外改写 HTTP UA，默认放行 443')
		]);
		const setModeUi = (m) => {
			selMode = m;
			cardA.className = 've-mode-card' + (m === 'kernel' ? ' active' : '');
			cardB.className = 've-mode-card' + (m === 'ua3f' ? ' active' : '');
			ua3fBox.style.display = (m === 'ua3f') ? '' : 'none';
			modeBadge.textContent = m === 'ua3f' ? '内核 + UA3F' : '原生内核';
		};
		cardA.addEventListener('click', () => setModeUi('kernel'));
		cardB.addEventListener('click', () => setModeUi('ua3f'));

		// Health & WAN Reconnect & 10s p0f/WAN Probe
		const healthPre = E('pre', { class: 've-pre' }, T(this.lastHealthText));
		const probeBadge = E('span', { class: 've-badge ' + (this.lastProbeVerdict || ''), style: this.lastProbeVerdict ? '' : 'display:none;' }, this.lastProbeBadgeTxt || '');
		const probePre = E('pre', { class: 've-pre', style: this.lastProbeText ? 'margin-top:8px;' : 'display:none;margin-top:8px;' }, T(this.lastProbeText || ''));
		const probeIfSel = E('select', { class: 've-sel', style: 'width:auto;min-height:30px;padding:3px 8px;' }, [
			E('option', { value: 'eth0' }, 'eth0 (WAN1)'),
			E('option', { value: 'vwan0' }, 'vwan0 (WAN2)')
		]);
		const probeBtn = E('button', {
			type: 'button',
			class: 'btn cbi-button',
			click: () => {
				probeBtn.disabled = true;
				let rem = 10;
				probeBtn.textContent = '抽检中 ' + rem + 's';
				probePre.style.display = '';
				probePre.textContent = '正在被动监听 WAN 口 10 秒（只看脱敏出站包头，不监控内网内容）...';
				const iv = setInterval(() => {
					rem = Math.max(1, rem - 1);
					probeBtn.textContent = '抽检中 ' + rem + 's';
				}, 1000);
				return callCampusP0fProbe('10', probeIfSel.value).then(r => {
					const v = (r && r.verdict) || 'warn';
					const bTxt = v === 'ok' ? '通过' : (v === 'err' ? '有暴露风险' : '注意');
					this.lastProbeVerdict = v;
					this.lastProbeBadgeTxt = bTxt;
					this.lastProbeText = (r && r.report) || '抽检完成，无输出';
					probeBadge.className = 've-badge ' + v;
					probeBadge.textContent = bTxt;
					probeBadge.style.display = '';
					probePre.textContent = this.lastProbeText;
				}).catch(err => {
					probePre.textContent = '抽检失败：' + (err.message || err);
				}).finally(() => {
					clearInterval(iv);
					probeBtn.disabled = false;
					probeBtn.textContent = '出口指纹抽检 (10s)';
				});
			}
		}, '出口指纹抽检 (10s)');
		const kpi204Val = E('div', { class: 've-kpi-val' }, '点击体检');
		const healthBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				healthBtn.disabled = true;
				healthPre.textContent = '体检中...';
				return callHealth().then(r => {
					const ok204 = r && r.miui_code === '204';
					kpi204Val.textContent = ok204 ? '正常 (204)' : ('异常 (' + ((r && r.miui_code) || '000') + ')');
					const txt = [
						'网关: ' + (r.ping_ok ? '通' : '不通') + ' ' + ((r.ping_summary || '').replace(/\n/g, ' ')),
						'本地 DNS: ' + (r.dns_ok ? '正常' : '超时'),
						'MIUI 204: ' + (ok204 ? '正常' : ('HTTP ' + (r.miui_code || '000'))) + ' · 百度: ' + (r.baidu_code || '000')
					].join('\n');
					this.lastHealthText = txt;
					healthPre.textContent = txt;
				}).finally(() => { healthBtn.disabled = false; });
			}
		}, '体检');

		const mkReconn = (iface, lbl) => {
			const b = E('button', {
				class: 'btn cbi-button',
				click: () => {
					b.disabled = true;
					return callWanReconnect(iface).then(r => {
						ui.addNotification(null, E('p', {}, T((r && r.message) || ('已重连 ' + lbl))), 'info');
						setTimeout(() => refresh(), 3500);
					}).finally(() => { b.disabled = false; });
				}
			}, '重连 ' + lbl);
			return b;
		};
		const reconnBtn = E('span', { style: 'display:inline-flex;gap:6px;flex-wrap:wrap;' }, [
			mkReconn('wan', 'WAN1'),
			mkReconn('wan2', 'WAN2')
		]);

		// Watchdog
		const wdOn = c.wd_enabled === 1;
		const wdLogPre = E('pre', { class: 've-pre' }, '点击「刷新」读取日志');
		const wdToggleBtn = E('button', {
			class: 'btn cbi-button ' + (wdOn ? '' : 'cbi-button-apply'),
			click: () => {
				wdToggleBtn.disabled = true;
				return callSetWatchdog(wdOn ? '0' : '1')
					.then(r => { ui.addNotification(null, E('p', {}, T((r && r.message) || '已更新')), 'info'); return refresh(); })
					.finally(() => { wdToggleBtn.disabled = false; });
			}
		}, wdOn ? '暂停' : '开启');
		const wdLogBtn = E('button', {
			class: 'btn cbi-button',
			style: 'margin-top:6px;',
			click: () => {
				wdLogBtn.disabled = true;
				wdLogPre.textContent = '读取中...';
				return callDiag('watchdog_log', '', '').then(r => { wdLogPre.textContent = (r && r.output) || '(无记录)'; })
					.finally(() => { wdLogBtn.disabled = false; });
			}
		}, '刷新');
		const wdBadgeCls = c.wd_mode === 'missing' ? '' : (wdOn ? 'ok' : 'warn');
		const wdBadgeTxt = c.wd_mode === 'missing' ? '未安装' : (wdOn ? '运行中' : '已暂停');

		// Collapsed Low-Level Spoofing Drawer
		const hnatSel = E('select', { class: 've-sel' }, [
			E('option', { value: '0', selected: !hnatOn ? 'selected' : null }, '关闭'),
			E('option', { value: '1', selected: hnatOn ? 'selected' : null }, '开启')
		]);
		const swSel = E('select', { class: 've-sel' }, [
			E('option', { value: '0', selected: c.flow_sw !== '1' ? 'selected' : null }, '关闭'),
			E('option', { value: '1', selected: c.flow_sw === '1' ? 'selected' : null }, '开启')
		]);
		const fcSel = E('select', { class: 've-sel' }, [
			E('option', { value: '1', selected: c.fullcone === '1' ? 'selected' : null }, '开启'),
			E('option', { value: '0', selected: c.fullcone !== '1' ? 'selected' : null }, '关闭')
		]);
		const macIfSel = E('select', { class: 've-sel' }, [
			E('option', { value: 'wan' }, 'WAN1 (eth0)'),
			E('option', { value: 'wan2' }, 'WAN2 (vwan0)')
		]);
		const wanMac = E('input', { class: 've-inp', value: c.wan_mac || '', placeholder: 'AA:BB:CC:DD:EE:FF' });
		macIfSel.addEventListener('change', () => { wanMac.value = macIfSel.value === 'wan2' ? (c.wan2_mac || '') : (c.wan_mac || ''); });
		const wanHost = E('select', { class: 've-sel' }, [
			E('option', { value: '*', selected: c.wan_hostname === '*' ? 'selected' : null }, '隐藏 (*)'),
			E('option', { value: 'OpenWrt', selected: c.wan_hostname !== '*' ? 'selected' : null }, '默认')
		]);
		const cidVal = ['hardware', 'none', 'auto'].includes(c.wan_sendcid) ? c.wan_sendcid : 'auto';
		const wanCid = E('select', { class: 've-sel' }, [
			E('option', { value: 'hardware', selected: cidVal === 'hardware' ? 'selected' : null }, 'hardware'),
			E('option', { value: 'none', selected: cidVal === 'none' ? 'selected' : null }, 'none'),
			E('option', { value: 'auto', selected: cidVal === 'auto' ? 'selected' : null }, 'auto')
		]);
		const saveNatBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				saveNatBtn.disabled = true;
				return callSetNat(hnatSel.value, swSel.value, fcSel.value)
					.then(r => { ui.addNotification(null, E('p', {}, T((r && r.message) || '已保存')), 'info'); return refresh(); })
					.finally(() => { saveNatBtn.disabled = false; });
			}
		}, '保存 NAT');
		const saveMacBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				saveMacBtn.disabled = true;
				return callSetMac(macIfSel.value, wanMac.value, wanHost.value, wanCid.value)
					.then(r => { ui.addNotification(null, E('p', {}, T((r && r.message) || '已保存')), 'info'); setTimeout(() => refresh(), 2000); })
					.finally(() => { saveMacBtn.disabled = false; });
			}
		}, '保存并重连 WAN');

		const lowDrawer = E('details', { class: 've-details' }, [
			E('summary', {}, '底层伪装与 NAT'),
			E('div', { class: 've-grid', style: 'margin-top:10px;' }, [
				E('div', { class: 've-card' }, [
					E('div', { class: 've-title', style: 'margin-bottom:8px;' }, 'HNAT 与 NAT'),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'HNAT'), hnatSel]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '软件分流'), swSel]),
					E('div', { class: 've-row', style: 'margin-bottom:0;' }, [E('div', { class: 've-lbl' }, 'FullCone'), fcSel]),
					E('div', { class: 've-actions' }, [saveNatBtn])
				]),
				E('div', { class: 've-card' }, [
					E('div', { class: 've-title', style: 'margin-bottom:8px;' }, 'WAN 终端伪装'),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '目标 WAN'), macIfSel]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'MAC 克隆'), wanMac]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, 'Hostname'), wanHost]),
					E('div', { class: 've-row', style: 'margin-bottom:0;' }, [E('div', { class: 've-lbl' }, 'ClientID'), wanCid]),
					E('div', { class: 've-actions' }, [saveMacBtn])
				])
			])
		]);

		const hnatAlert = hnatOn ? E('div', { class: 've-g-banner err', style: 'margin-top:0;margin-bottom:10px;' }, [
			E('div', {}, [
				E('div', { style: 'font-weight:700;font-size:13.5px;' }, 'HNAT 已开启，防共享规则失效'),
				E('div', { class: 've-sub' }, '硬件加速会绕过 TTL/IPID 改写，请立即关闭')
			]),
			E('button', {
				type: 'button',
				class: 'btn cbi-button',
				click: () => { lowDrawer.open = true; if (lowDrawer.scrollIntoView) lowDrawer.scrollIntoView({ behavior: 'smooth' }); }
			}, '去关闭')
		]) : '';

		const cStatusBadge = E('span', { class: 've-badge ' + (hnatOn ? 'err' : 'ok') }, hnatOn ? '异常' : '正常');
		const cTtlTotal = E('div', { class: 've-kpi-val' }, String(ttlTotal) + ' 包');
		const cHnatVal = E('div', { class: 've-kpi-val' }, hnatOn ? '已开启' : '已关闭');
		const cWanUpVal = E('div', { class: 've-kpi-val' }, fmtUptime(s.wan_uptime, s.wan_up === 1));
		const cWdBadge = E('span', { class: 've-badge ' + wdBadgeCls }, wdBadgeTxt);
		const cWanIpSub = E('span', { class: 've-sub ve-mono' }, T(s.wan_ip || '--'));
		lr.cStatusBadge = cStatusBadge;
		lr.cTtlTotal = cTtlTotal;
		lr.cHnatVal = cHnatVal;
		lr.cWanUpVal = cWanUpVal;
		lr.cWdBadge = cWdBadge;
		lr.cWanIpSub = cWanIpSub;

		return E('div', { class: 've-wrap' }, [
			// 1. Campus Status
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', { style: 'display:flex;align-items:center;gap:8px;' }, [
						E('div', { class: 've-title' }, '校园网状态'),
						cStatusBadge
					]),
					E('div', { class: 've-actions', style: 'margin-top:0;' }, [healthBtn, reconnBtn])
				]),
				hnatAlert,
				E('div', { class: 've-g-kpi4' }, [
					E('div', { class: 've-kpi' }, [
						E('div', { class: 've-kpi-lbl' }, '防共享命中'),
						cTtlTotal
					]),
					E('div', { class: 've-kpi' }, [
						E('div', { class: 've-kpi-lbl' }, 'HNAT'),
						cHnatVal
					]),
					E('div', { class: 've-kpi' }, [
						E('div', { class: 've-kpi-lbl' }, '校园网 204'),
						kpi204Val
					]),
					E('div', { class: 've-kpi' }, [
						E('div', { class: 've-kpi-lbl' }, 'WAN 在线'),
						cWanUpVal
					])
				])
			]),

			// 2. Anti-Detection Config
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', { style: 'display:flex;align-items:center;gap:8px;' }, [
						E('div', { class: 've-title' }, '防共享检测'),
						modeBadge
					]),
					saveCampusBtn
				]),
				E('div', { class: 've-mode-grid' }, [cardA, cardB]),
				E('div', { class: 've-g-chip3' }, [chipTtl, chipTs, chipIpid]),
				E('div', { class: 've-g-chip3', style: 'margin-top:8px;' }, [chipV6, chipNtp, chipDns]),
				E('div', { class: 've-g-chip3', style: 'margin-top:8px;' }, [chipPcdnUdp, chipPcdnDns, chipNat4]),
				ua3fBox
			]),

			// 3. Watchdog & Health
			E('div', { class: 've-grid' }, [
				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [
						E('div', { style: 'display:flex;align-items:center;gap:8px;' }, [
							E('div', { class: 've-title' }, '断网看门狗'),
							cWdBadge
						]),
						wdToggleBtn
					]),
					E('details', { class: 've-details-sm' }, [
						E('summary', {}, '最近日志'),
						wdLogBtn,
						wdLogPre
					])
				]),
				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [
						E('div', { style: 'display:flex;align-items:center;gap:8px;' }, [
							E('div', { class: 've-title' }, '校园网体检'),
							probeBadge
						]),
						E('div', { style: 'display:flex;align-items:center;gap:8px;' }, [
							cWanIpSub,
							probeIfSel,
							probeBtn
						])
					]),
					healthPre,
					probePre
				])
			]),

			// 4. Low-Level Drawer
			lowDrawer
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

		const wanDnsTxt = (dpOn && pwOn) ? 'DoH(8) + PW2(9)' : (pwOn ? 'PassWall2 内置分流 DNS' : (dpOn ? 'Dnsproxy DoH (#5453)' : '网关 ' + (s.wan_gw || '--')));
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
						(lr.pSysUpSub = E('div', { class: 've-node-sub' }, (s.lan_ip || '--') + ' · 已运行 ' + fmtUptime(s.sys_uptime || s.wan_uptime, true)))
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

		const proxyNodes = Array.isArray(panel.proxy_nodes) && panel.proxy_nodes.length
			? panel.proxy_nodes
			: nodes.filter(n => n.protocol !== '_shunt' && n.protocol !== '_direct' && n.protocol !== '_blackhole');

		let curEnabled = (panel.pw_enabled === '1' || d.pw_enabled === '1') ? '1' : '0';
		let curMode = panel.merlin_mode || (panel.acl_policy === 'whitelist' ? 'device_whitelist' : 'cn_whitelist');
		if (!['cn_whitelist', 'device_whitelist', 'global'].includes(curMode)) curMode = 'cn_whitelist';
		let curNode = panel.active_node || (proxyNodes[0] ? proxyNodes[0].id : '');

		const modeDefs = [
			{ id: 'cn_whitelist', title: '大陆白名单', tag: '推荐', desc: '国内内核直连，海外走单节点' },
			{ id: 'device_whitelist', title: '仅指定设备', tag: '最隐蔽', desc: '默认全直连，仅白名单走代理' },
			{ id: 'global', title: '全局代理', tag: '临时', desc: '全流量走单节点' }
		];

		const heroBadge = E('span', { class: 've-badge ' + (curEnabled === '1' ? 'ok' : '') },
			curEnabled === '1' ? '运行中' : '已关闭');
		const syncHint = E('span', { class: 've-sub' }, '');

		const modeBtnMap = {};
		let syncPolicyBar = null;
		let masterSw = null;

		const updateHeroText = () => {
			heroBadge.className = 've-badge ' + (curEnabled === '1' ? 'ok' : '');
			heroBadge.textContent = curEnabled === '1' ? '运行中' : '已关闭';
			if (masterSw && masterSw.inp) masterSw.inp.checked = (curEnabled === '1');
		};

		const applyMode = (nextEn, nextMode, nextNode) => {
			const prev = { en: curEnabled, mode: curMode, node: curNode };
			curEnabled = nextEn;
			curMode = nextMode;
			curNode = nextNode;

			updateHeroText();
			Object.keys(modeBtnMap).forEach(k => {
				modeBtnMap[k].className = 've-g-mode' + (k === curMode ? ' active' : '');
			});
			if (syncPolicyBar) syncPolicyBar(curMode === 'device_whitelist' ? 'whitelist' : 'blacklist');
			syncHint.textContent = '2 秒后生效...';

			return callSetPw2Merlin(curEnabled, curMode, curNode).then(r => {
				if (r && r.ok === false) {
					curEnabled = prev.en; curMode = prev.mode; curNode = prev.node;
					updateHeroText();
					Object.keys(modeBtnMap).forEach(k => {
						modeBtnMap[k].className = 've-g-mode' + (k === curMode ? ' active' : '');
					});
					ui.addNotification(null, E('p', {}, T(r.message || '切换失败')), 'error');
					syncHint.textContent = '';
					return;
				}
				panel.pw_enabled = curEnabled;
				panel.merlin_mode = curMode;
				panel.active_node = curNode;
				panel.acl_policy = (curMode === 'device_whitelist') ? 'whitelist' : 'blacklist';
				syncHint.textContent = '生效中...';
				clearTimeout(this._merlinSyncTimer);
				this._merlinSyncTimer = setTimeout(() => { syncHint.textContent = '已生效'; }, 3000);
			}).catch(err => {
				curEnabled = prev.en; curMode = prev.mode; curNode = prev.node;
				updateHeroText();
				ui.addNotification(null, E('p', {}, T('切换失败：' + (err.message || err))), 'error');
				syncHint.textContent = '';
			});
		};

		// 1. Proxy Master Control + Proxy Risk Score Banner (Pure Proxy)
		masterSw = makeToggleSwitch(curEnabled === '1', (checked) => {
			applyMode(checked ? '1' : '0', curMode, curNode);
		});

		const nodeSel = E('select', {
			class: 've-sel',
			style: 'width:auto;min-width:140px;max-width:210px;',
			change: (ev) => { if (ev.target.value) applyMode(curEnabled, curMode, ev.target.value); }
		}, proxyNodes.length
			? proxyNodes.map(n => E('option', { value: n.id, selected: n.id === curNode ? 'selected' : null }, n.remarks || n.id))
			: [E('option', { value: '' }, '未检测到节点')]);

		const scoreRing = E('div', { class: 've-g-ring' }, ['--', E('small', {}, '特征分')]);
		const verdictEl = E('div', { style: 'font-weight:700;font-size:13.5px;' }, '检测中...');
		const descEl = E('div', { class: 've-sub' }, '正在读取单节点连接占比');
		const netTxt = E('span', { class: 've-sub' }, '');

		const audShare = E('span', { class: 've-badge ok' }, '--');
		const audConns = E('span', { class: 've-badge ok' }, '--');
		const audAlt = E('span', { class: 've-badge ok' }, '--');
		const audMem = E('span', { class: 've-badge ok' }, '--');

		let triggerCaptureFromBanner = null;
		const quickCapBtn = E('button', {
			type: 'button',
			class: 'btn cbi-button',
			style: 'display:none;',
			click: () => { if (triggerCaptureFromBanner) triggerCaptureFromBanner(); }
		}, '去抓包');

		const riskBanner = E('div', { class: 've-g-banner' }, [
			E('div', { style: 'display:flex;align-items:center;gap:10px;flex:1;min-width:190px;' }, [
				scoreRing,
				E('div', {}, [verdictEl, descEl])
			]),
			quickCapBtn
		]);

		const paintGuard = (g) => {
			if (!g || !g.ok) return;
			const isWarn = g.level === 'warn';
			riskBanner.className = 've-g-banner' + (isWarn ? ' warn' : '');
			clearEl(scoreRing);
			scoreRing.appendChild(document.createTextNode ? document.createTextNode(String(g.score ?? 0)) : String(g.score ?? 0));
			scoreRing.appendChild(E('small', {}, '特征分'));
			verdictEl.textContent = g.summary || '单节点代理特征平稳';
			descEl.textContent = '代理占比 ' + (g.proxy_pct || 0) + '% (' + (g.proxy_conns || 0) + '/' + ((g.proxy_conns || 0) + (g.direct_conns || 0)) + ') · 内存余 ' + (g.mem_mb || 0) + 'M';
			quickCapBtn.style.display = isWarn ? '' : 'none';

			audShare.className = 've-badge ' + ((g.score_share || 0) >= 30 ? 'warn' : 'ok');
			audShare.textContent = (g.score_share || 0) + ' 分 · ' + (g.proxy_pct || 0) + '%';
			audConns.className = 've-badge ' + ((g.score_conns || 0) >= 16 ? 'warn' : 'ok');
			audConns.textContent = (g.score_conns || 0) + ' 分 · ' + (g.proxy_conns || 0) + ' 条';
			audAlt.className = 've-badge ' + ((g.score_alt || 0) >= 10 ? 'warn' : 'ok');
			audAlt.textContent = (g.score_alt || 0) + ' 分 · ' + (g.p_alt || 0) + ' 条';
			audMem.className = 've-badge ' + ((g.mem_mb || 0) < 80 ? 'warn' : 'ok');
			audMem.textContent = (g.mem_mb || 0) + ' MB';
		};

		const loadGuard = () => callPw2GuardStatus().then(g => {
			this.guardStatus = g;
			paintGuard(g);
		}).catch(() => {});
		if (this.guardStatus) paintGuard(this.guardStatus);
		setTimeout(loadGuard, 50);

		const checkNetBtn = E('button', {
			type: 'button',
			class: 'btn cbi-button',
			click: () => {
				checkNetBtn.disabled = true;
				checkNetBtn.textContent = '测速中...';
				return Promise.all([callPw2CheckNet(), loadGuard()]).then(([res]) => {
					if (res && res.ok) {
						const cn = res.cn || {};
						const w2 = res.wan2 || {};
						const fg = res.foreign || {};
						netTxt.textContent = 'W1 ' + (cn.ok ? (cn.ms + 'ms') : '断') + ' · W2 ' + (w2.ok ? (w2.ms + 'ms') : '断') + ' · 代理 ' + (fg.ok ? (fg.ms + 'ms') : '断');
					}
				}).finally(() => {
					checkNetBtn.disabled = false;
					checkNetBtn.textContent = '测连通';
				});
			}
		}, '测连通');

		const heroCard = E('div', { class: 've-card' }, [
			E('div', { class: 've-g-hero' }, [
				E('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' }, [
					E('div', { class: 've-title' }, '科学上网'),
					heroBadge,
					netTxt,
					syncHint
				]),
				E('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' }, [
					nodeSel,
					checkNetBtn,
					masterSw.lbl
				])
			]),
			riskBanner,
			E('details', { class: 've-details-sm', style: 'margin-top:9px;' }, [
				E('summary', {}, '代理特征明细'),
				E('div', { class: 've-g-audit' }, [
					E('div', { class: 've-g-audit-item' }, [E('span', {}, '单节点流量占比'), audShare]),
					E('div', { class: 've-g-audit-item' }, [E('span', {}, '单目标长连接'), audConns]),
					E('div', { class: 've-g-audit-item' }, [E('span', {}, '非标端口 / UDP'), audAlt]),
					E('div', { class: 've-g-audit-item' }, [E('span', {}, '可用内存'), audMem])
				])
			])
		]);

		// 2. Split Modes
		const modeCard = E('div', { class: 've-card' }, [
			E('div', { class: 've-head' }, [
				E('div', { class: 've-title' }, '分流模式'),
				E('span', { class: 've-badge ok' }, '内核直连')
			]),
			E('div', { class: 've-g-modes' }, modeDefs.map(m => {
				const b = E('button', {
					type: 'button',
					class: 've-g-mode' + (curMode === m.id ? ' active' : ''),
					click: () => {
						if (curMode === m.id && curEnabled === '1') return;
						applyMode('1', m.id, curNode);
					}
				}, [
					E('div', { class: 've-g-mode-top' }, [E('span', {}, m.title), E('span', { class: 've-badge info' }, m.tag)]),
					E('div', { class: 've-g-mode-desc' }, m.desc)
				]);
				modeBtnMap[m.id] = b;
				return b;
			}))
		]);

		// 3. On-Demand 60s Capture & Domain Override
		this.capFilter = this.capFilter || 'proxy';
		this.recentShuntUndo = this.recentShuntUndo || [];
		const capListEl = E('div', { class: 've-g-cap-list' });
		const capStatusEl = E('span', { class: 've-sub', style: 'display:none;' }, '');
		const undoBarEl = E('div', { style: 'display:none;margin-top:8px;padding:7px 10px;border-radius:8px;background:rgba(37,99,235,.06);border:1px solid rgba(37,99,235,.18);align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;' });
		const renderUndoBar = () => {
			clearEl(undoBarEl);
			if (!this.recentShuntUndo.length) { undoBarEl.style.display = 'none'; return; }
			const last = this.recentShuntUndo[this.recentShuntUndo.length - 1];
			undoBarEl.style.display = 'flex';
			undoBarEl.appendChild(E('span', { class: 've-sub ve-mono' }, '最近已加' + (last.group === 'DirectFront' ? '直连：' : '代理：') + last.domain));
			undoBarEl.appendChild(E('button', {
				type: 'button',
				class: 'btn cbi-button',
				click: (ev) => {
					ev.target.disabled = true;
					const targetDom = /^(domain|full|regexp|geosite|keyword):/i.test(last.domain) ? last.domain : ('domain:' + last.domain);
					callSetPw2Shunt(last.group, 'del', targetDom).then(() => {
						this.recentShuntUndo.pop();
						renderUndoBar();
						ui.addNotification(null, E('p', {}, T('已撤销：' + last.domain)), 'info');
						return refresh();
					});
				}
			}, '撤销'));
		};
		const pushUndo = (group, domain) => {
			this.recentShuntUndo.push({ group, domain });
			if (this.recentShuntUndo.length > 5) this.recentShuntUndo.shift();
			renderUndoBar();
		};
		renderUndoBar();

		const renderCapList = (conns) => {
			clearEl(capListEl);
			const seen = new Set();
			const rows = [];
			(conns || []).forEach(item => {
				if (this.capFilter === 'proxy' && item.route !== 'proxy') return;
				const host = (item.host || (item.target || '').replace(/:\d+$/, '')).trim();
				if (!host || seen.has(host)) return;
				seen.add(host);
				rows.push({ host, route: item.route, device: item.device || item.src_ip || '', time: item.time || '' });
			});
			if (!rows.length) return;
			rows.slice(0, 20).forEach(r => {
				const rootDom = extractRootDomain(r.host);
				const actBtns = [
					E('button', {
						type: 'button',
						class: 'btn cbi-button cbi-button-apply',
						click: (ev) => {
							ev.target.disabled = true;
							callSetPw2Shunt('DirectFront', 'add', r.host).then(res => {
								pushUndo('DirectFront', r.host);
								ui.addNotification(null, E('p', {}, T((res && res.message)) || ('已直连：' + r.host)), 'info');
								ev.target.textContent = '已直连';
							});
						}
					}, '拉直连')
				];
				if (rootDom && rootDom !== r.host.toLowerCase()) {
					actBtns.push(E('button', {
						type: 'button',
						class: 'btn cbi-button',
						title: '按主域直连：' + rootDom,
						click: (ev) => {
							ev.target.disabled = true;
							callSetPw2Shunt('DirectFront', 'add', rootDom).then(res => {
								pushUndo('DirectFront', rootDom);
								ui.addNotification(null, E('p', {}, T((res && res.message)) || ('已按主域直连：' + rootDom)), 'info');
								ev.target.textContent = '已合主域';
							});
						}
					}, '主域直连'));
				}
				actBtns.push(E('button', {
					type: 'button',
					class: 'btn cbi-button',
					click: (ev) => {
						ev.target.disabled = true;
						callSetPw2Shunt('ProxyFront', 'add', r.host).then(res => {
							pushUndo('ProxyFront', r.host);
							ui.addNotification(null, E('p', {}, T((res && res.message)) || ('已代理：' + r.host)), 'info');
							ev.target.textContent = '已代理';
						});
					}
				}, '拉代理'));
				capListEl.appendChild(E('div', { class: 've-g-cap-row' }, [
					E('div', { style: 'min-width:0;flex:1;' }, [
						E('div', { class: 've-mono', style: 'font-size:12.5px;font-weight:600;word-break:break-all;' }, r.host),
						E('div', { class: 've-sub' }, r.device ? (r.device + ' · ' + r.time) : r.time)
					]),
					E('div', { style: 'display:flex;gap:6px;flex-shrink:0;flex-wrap:wrap;' }, actBtns)
				]));
			});
		};
		renderCapList(allConns);

		const stopCapPoll = () => {
			if (this._capPollTimer) { clearInterval(this._capPollTimer); this._capPollTimer = null; }
		};
		let capUntil = Number(panel.capture_until || 0);
		const capBtn = E('button', { type: 'button', class: 'btn cbi-button cbi-button-apply' }, '抓 60 秒');
		const capStopBtn = E('button', { type: 'button', class: 'btn cbi-button', style: 'display:none;' }, '停止');

		const startCapPoll = (untilEpoch) => {
			capUntil = untilEpoch;
			stopCapPoll();
			const tick = () => {
				const rem = Math.max(0, capUntil - Math.floor(Date.now() / 1000));
				if (rem <= 0 || this.activeTab !== 'proxy') {
					stopCapPoll();
					capBtn.disabled = false;
					capBtn.textContent = '抓 60 秒';
					capStopBtn.style.display = 'none';
					capStatusEl.style.display = '';
					capStatusEl.textContent = '抓取结束，日志已关闭';
					return;
				}
				capBtn.disabled = true;
				capBtn.textContent = '抓取中 ' + rem + 's';
				capStopBtn.style.display = '';
				capStatusEl.style.display = '';
				capStatusEl.textContent = '抓取中（剩余 ' + rem + 's，到点自动关日志）';
				if (typeof document !== 'undefined' && document.hidden) return;
				callPw2Conns().then(res => {
					this.pw2Conns = res || {};
					renderCapList(Array.isArray(this.pw2Conns.conns) ? this.pw2Conns.conns : []);
				}).catch(() => {});
			};
			tick();
			this._capPollTimer = setInterval(tick, 3000);
		};
		if (capUntil > Math.floor(Date.now() / 1000)) startCapPoll(capUntil);

		const startCapture = () => {
			capBtn.disabled = true;
			capBtn.textContent = '启动中...';
			callPw2Capture60s('start').then(r => {
				if (r && r.ok) startCapPoll(Number(r.capture_until || (Math.floor(Date.now() / 1000) + 60)));
				else {
					capBtn.disabled = false;
					capBtn.textContent = '抓 60 秒';
					ui.addNotification(null, E('p', {}, T((r && r.message)) || '启动失败'), 'error');
				}
			});
		};
		capBtn.addEventListener('click', startCapture);
		capStopBtn.addEventListener('click', () => {
			stopCapPoll();
			callPw2Capture60s('stop').then(() => {
				capBtn.disabled = false;
				capBtn.textContent = '抓 60 秒';
				capStopBtn.style.display = 'none';
				capStatusEl.style.display = '';
				capStatusEl.textContent = '已停止，日志已关闭';
			});
		});

		const quickDom = E('input', { class: 've-inp', style: 'flex:1;min-width:160px;', placeholder: '手动输入域名' });
		const addDirectBtn = E('button', {
			type: 'button',
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				if (!quickDom.value.trim()) return;
				addDirectBtn.disabled = true;
				const val = quickDom.value.trim();
				return callSetPw2Shunt('DirectFront', 'add', val)
					.then(r => { pushUndo('DirectFront', val); ui.addNotification(null, E('p', {}, T((r && r.message)) || '已加入直连'), 'info'); return refresh(); })
					.finally(() => { addDirectBtn.disabled = false; });
			}
		}, '加直连');
		const addProxyBtn = E('button', {
			type: 'button',
			class: 'btn cbi-button',
			click: () => {
				if (!quickDom.value.trim()) return;
				addProxyBtn.disabled = true;
				const val = quickDom.value.trim();
				return callSetPw2Shunt('ProxyFront', 'add', val)
					.then(r => { pushUndo('ProxyFront', val); ui.addNotification(null, E('p', {}, T((r && r.message)) || '已加入代理'), 'info'); return refresh(); })
					.finally(() => { addProxyBtn.disabled = false; });
			}
		}, '加代理');

		const groupNames = ['DirectFront', 'ProxyFront'];
		if (!groupNames.includes(this.shuntGroup)) this.shuntGroup = 'DirectFront';
		const groupSel = E('select', {
			class: 've-sel',
			style: 'width:auto;',
			change: (ev) => { this.shuntGroup = ev.target.value; refresh(); }
		}, groupNames.map(g => E('option', { value: g, selected: this.shuntGroup === g ? 'selected' : null },
			(g === 'DirectFront' ? '直连名单' : '代理名单') + ' (' + ((shunts[g] || []).length) + ')')));

		const curDomains = Array.isArray(shunts[this.shuntGroup]) ? shunts[this.shuntGroup] : [];
		const shuntRows = curDomains.length ? curDomains.map(dom => E('div', { class: 've-list-row' }, [
			E('span', { class: 've-mono' }, T(dom)),
			E('button', {
				type: 'button',
				class: 'btn cbi-button',
				click: () => callSetPw2Shunt(this.shuntGroup, 'del', dom).then(() => refresh())
			}, '删除')
		])) : [];

		const fixCard = E('div', { class: 've-card' }, [
			E('div', { class: 've-head' }, [
				E('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' }, [
					E('div', { class: 've-title' }, '误走纠偏'),
					capStatusEl
				]),
				E('div', { class: 've-chip-row' }, [capBtn, capStopBtn])
			]),
			capListEl,
			undoBarEl,
			E('div', { style: 'display:flex;gap:7px;flex-wrap:wrap;margin-top:10px;' }, [
				quickDom, addDirectBtn, addProxyBtn, groupSel
			]),
			shuntRows.length ? E('div', { class: 've-shunt-list', style: 'margin-top:8px;' }, shuntRows) : ''
		]);
		triggerCaptureFromBanner = () => {
			if (fixCard.scrollIntoView) fixCard.scrollIntoView({ behavior: 'smooth' });
			startCapture();
		};

		// 4. Device Shunt (Whitelist / Blacklist + 0ms Optimistic UI + 2s Debounced Restart)
		const devRows = devices.length ? devices.map(dev => {
			const devKey = dev.rule_id || dev.ip || dev.mac || dev.hostname;
			const isOpen = this.openDevKey === devKey;

			const nOpts = [E('option', { value: 'default', selected: dev.node === 'default' ? 'selected' : null }, '跟随默认（分流）')];
			nodes.forEach(n => {
				const tag = n.protocol === '_shunt' ? '[分流] ' : '[代理] ';
				nOpts.push(E('option', { value: n.id, selected: dev.node === n.id ? 'selected' : null }, tag + (n.remarks || n.id)));
			});
			const nodeSel = E('select', { class: 've-sel', style: 'width:auto;min-width:150px;' }, nOpts);
			const tcpChk = E('input', { type: 'checkbox', checked: dev.tcp_on ? 'checked' : null });
			const udpChk = E('input', { type: 'checkbox', checked: dev.udp_on ? 'checked' : null });

			const segBtns = {};
			const updateSegUI = (activeMode) => {
				dev.mode = activeMode;
				Object.keys(segBtns).forEach(k => {
					const meta = segBtns[k];
					meta.el.className = 've-seg-btn' + (k === activeMode ? (' active ' + meta.cls) : '');
				});
			};

			const submitAcl = (nextMode, btnEl, tempMin) => {
				const prevMode = dev.mode;
				updateSegUI(nextMode);
				if (this._aclHintEl) this._aclHintEl.textContent = tempMin ? ('临时全局 ' + tempMin + ' 分钟，2 秒后生效...') : '2 秒后合并生效...';
				if (btnEl) btnEl.disabled = true;
				return callSetPw2Acl(
					dev.rule_id || '',
					dev.remarks || dev.hostname || dev.ip,
					dev.ip || dev.mac || '',
					nextMode,
					nodeSel.value,
					tcpChk.checked ? '1' : '0',
					udpChk.checked ? '1' : '0',
					String(tempMin || 0)
				).then(r => {
					if (r && r.ok === false) {
						updateSegUI(prevMode);
						ui.addNotification(null, E('p', {}, T(r.message || '保存失败')), 'error');
						return;
					}
					if (r && r.rule_id) dev.rule_id = r.rule_id;
					if (this._aclHintEl) this._aclHintEl.textContent = '合并生效中...';
					clearTimeout(this._aclSyncTimer);
					this._aclSyncTimer = setTimeout(() => {
						if (this._aclHintEl) this._aclHintEl.textContent = '已生效';
					}, 3200);
				}).catch(err => {
					updateSegUI(prevMode);
					ui.addNotification(null, E('p', {}, T('保存失败：' + (err.message || err))), 'error');
				}).finally(() => { if (btnEl) btnEl.disabled = false; });
			};

			const mkSeg = (mVal, lbl, extraCls) => {
				const isAct = dev.mode === mVal;
				const b = E('button', {
					type: 'button',
					class: 've-seg-btn' + (isAct ? (' active ' + (extraCls || '')) : ''),
					click: () => { if (dev.mode !== mVal) return submitAcl(mVal, b); }
				}, lbl);
				segBtns[mVal] = { el: b, cls: extraCls || '' };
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
			}, '保存');

			const remInp = E('input', { class: 've-inp', style: 'width:140px;', value: dev.custom_name || '', placeholder: '设备备注名' });
			const remBtn = E('button', {
				type: 'button',
				class: 'btn cbi-button',
				click: () => {
					if (!dev.mac) return;
					remBtn.disabled = true;
					return callSetDeviceRemark(dev.mac, remInp.value.trim()).then(r => {
						ui.addNotification(null, E('p', {}, T((r && r.message) || '已更新备注')), 'info');
						return refresh();
					}).finally(() => { remBtn.disabled = false; });
				}
			}, '改名');
			const temp30Btn = E('button', {
				type: 'button',
				class: 'btn cbi-button',
				click: () => submitAcl('global', temp30Btn, 30).then(() => setTimeout(() => refresh(), 400))
			}, '临时全局 30m');
			const drawerEl = E('div', { class: 've-dev-drawer', style: isOpen ? '' : 'display:none;' }, [
				E('div', { style: 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;' }, [
					E('span', { class: 've-lbl' }, '节点'),
					nodeSel,
					E('label', { class: 've-lbl', style: 'display:inline-flex;align-items:center;gap:4px;cursor:pointer;' }, [tcpChk, 'TCP']),
					E('label', { class: 've-lbl', style: 'display:inline-flex;align-items:center;gap:4px;cursor:pointer;' }, [udpChk, 'UDP']),
					dev.mac ? remInp : '',
					dev.mac ? remBtn : ''
				]),
				E('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;' }, [temp30Btn, saveDetailBtn])
			]);

			const detailBtn = E('button', {
				type: 'button',
				class: 'btn cbi-button',
				click: () => {
					const nowHidden = drawerEl.style.display === 'none';
					drawerEl.style.display = nowHidden ? '' : 'none';
					detailBtn.textContent = nowHidden ? '收起' : '高级';
					this.openDevKey = nowHidden ? devKey : null;
				}
			}, isOpen ? '收起' : '高级');

			const stCls = dev.state === 'active' ? 'ok' : (dev.state === 'stale' ? 'warn' : '');
			const stLbl = dev.state === 'active' ? '活跃' : (dev.state === 'stale' ? '休眠' : '离线');
			const metaParts = [];
			if (dev.today_rx > 0 || dev.today_tx > 0) metaParts.push('今日 ↓' + fmtBytes(dev.today_rx || 0) + ' ↑' + fmtBytes(dev.today_tx || 0));
			if (dev.conns_cnt > 0) metaParts.push(dev.conns_cnt + ' 连接');
			if (dev.wifi_band) metaParts.push(dev.wifi_band);
			if (dev.ip) metaParts.push(dev.ip);
			if (dev.mac) metaParts.push(dev.mac);
			const tgRemMin = dev.temp_global_until ? Math.max(1, Math.ceil((dev.temp_global_until - Math.floor(Date.now() / 1000)) / 60)) : 0;
			const tgBadgeEl = tgRemMin > 0 ? E('span', { class: 've-badge warn' }, '临时全局 剩 ' + tgRemMin + 'm') : '';
			if (tgBadgeEl && this._liveRefs) {
				if (!Array.isArray(this._liveRefs.pTempBadges)) this._liveRefs.pTempBadges = [];
				this._liveRefs.pTempBadges.push({ el: tgBadgeEl, until: dev.temp_global_until });
			}

			return E('div', { class: 've-dev-card' }, [
				E('div', { class: 've-dev-main' }, [
					E('div', { class: 've-dev-info' }, [
						E('div', { class: 've-dev-name-row' }, [
							E('span', { class: 've-dev-name' }, T(dev.remarks || dev.hostname || '--')),
							E('span', { class: 've-badge ' + stCls }, stLbl),
							dev.subnet_label ? E('span', { class: 've-badge ' + (dev.iface === 'br-lan2' ? 'info' : '') }, T(dev.subnet_label)) : '',
							tgBadgeEl
						]),
						E('div', { class: 've-sub ve-mono', style: 'margin-top:3px;' }, T(metaParts.join(' · ') || '--'))
					]),
					E('div', { class: 've-dev-right' }, [
						E('div', { class: 've-seg' }, [
							mkSeg('shunt', '走分流', ''),
							mkSeg('direct', '直连', 'direct'),
							mkSeg('global', '全局', 'global')
						]),
						detailBtn
					])
				]),
				drawerEl
			]);
		}) : [E('div', { class: 've-sub' }, '暂无活跃设备')];

		const deviceCard = (() => {
			let curPolicy = panel.acl_policy === 'whitelist' ? 'whitelist' : 'blacklist';
			const hintEl = E('span', { class: 've-sub' }, '');
			this._aclHintEl = hintEl;

			const btnBlack = E('button', {
				type: 'button',
				class: 've-seg-btn' + (curPolicy === 'blacklist' ? ' active' : '')
			}, '黑名单（默认分流）');
			const btnWhite = E('button', {
				type: 'button',
				class: 've-seg-btn' + (curPolicy === 'whitelist' ? ' active direct' : '')
			}, '白名单（默认直连）');

			syncPolicyBar = (p) => {
				curPolicy = p;
				btnBlack.className = 've-seg-btn' + (curPolicy === 'blacklist' ? ' active' : '');
				btnWhite.className = 've-seg-btn' + (curPolicy === 'whitelist' ? ' active direct' : '');
			};

			const switchPolicy = (nextP) => {
				if (curPolicy === nextP) return;
				syncPolicyBar(nextP);
				hintEl.textContent = '2 秒后生效...';
				return callSetPw2Policy(nextP).then(r => {
					if (r && r.ok === false) {
						ui.addNotification(null, E('p', {}, T(r.message || '切换失败')), 'error');
						return refresh();
					}
					panel.acl_policy = nextP;
					hintEl.textContent = '已生效';
					setTimeout(() => refresh(), 400);
				});
			};
			btnBlack.addEventListener('click', () => switchPolicy('blacklist'));
			btnWhite.addEventListener('click', () => switchPolicy('whitelist'));

			return E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', { style: 'display:flex;align-items:center;gap:8px;' }, [
						E('div', { class: 've-title' }, '设备分流'),
						(() => { const b = E('span', { class: 've-badge info' }, (counts.active || 0) + ' / ' + (counts.online || 0) + ' 台'); if (this._liveRefs) this._liveRefs.pDevCntBadge = b; return b; })(),
						hintEl
					]),
					E('div', { class: 've-seg' }, [btnBlack, btnWhite])
				]),
				E('div', {}, devRows)
			]);
		})();

		return E('div', { class: 've-wrap' }, [
			heroCard,
			modeCard,
			fixCard,
			deviceCard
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
				const pDp = callSetDp(st.dpOn ? '1' : '0', dpUp.value, dpBoot.value, dpAaaa.value, dpAlls.value);
				const pPw = (st.pwOn !== (d.pw_enabled === '1'))
					? callSetPw2(st.pwOn ? '1' : '0', d.pw_node || 'nil')
					: Promise.resolve(null);
				const p = Promise.all([pDp, pPw]).then(([r1, r2]) => {
					if (r1 && r1.ok === false) return r1;
					if (r2 && r2.ok === false) return r2;
					return { ok: true, message: '已独立保存：Dnsproxy=' + (st.dpOn ? '开' : '关') + ' · PassWall2=' + (st.pwOn ? '开' : '关') };
				});
				return p.then(r => {
					ui.addNotification(null, E('p', {}, T((r && r.message) || '已保存')), (r && r.ok === false) ? 'error' : 'info');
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
					.then(r => { ui.addNotification(null, E('p', {}, T((r && r.message) || '已添加')), 'info'); return refresh(); })
					.finally(() => { addHostBtn.disabled = false; });
			}
		}, '添加');

		const hostRows = hosts.length ? hosts.map(h => E('div', { class: 've-list-row' }, [
			E('span', { class: 've-mono' }, T(h.name + '  →  ' + h.ip)),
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
			E('span', { class: 've-mono' }, T(pf.name + ' · :' + pf.src_dport + ' → ' + pf.dest_ip + ':' + pf.dest_port)),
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

		// Per-Device Real-time Speed + Daily/Weekly/Monthly Traffic Table (Bandix, no charts)
		this.bandixRange = this.bandixRange || '1d';
		this.bandixSort = this.bandixSort || 'live';
		if (typeof this.bandixLive === 'undefined') this.bandixLive = true;

		const bxBadge = E('span', { class: 've-badge info' }, '加载中...');
		const bxBody = E('div', { style: 'margin-top:8px;overflow-x:auto;' });
		const bxRangeBtns = {};
		const bxSortBtns = {};
		let lastBandixResp = null;
		let bxInFlight = false;
		let bxSeq = 0;

		const rangeLabel = (r) => r === '7d' ? '近 7 天' : (r === '30d' ? '近 30 天' : '今日');

		const renderBandixTable = (r) => {
			clearEl(bxBody);
			if (!r || !r.running) {
				bxBadge.className = 've-badge warn';
				bxBadge.textContent = '未连接';
				bxBody.appendChild(E('div', { class: 've-sub' }, (r && r.message) || 'Bandix 未运行'));
				return;
			}
			const devs = (Array.isArray(r.devices) ? r.devices : []).slice();
			const activeCnt = devs.filter(d => ((d.rx_rate || 0) + (d.tx_rate || 0)) >= 1024).length;
			bxBadge.className = 've-badge ok';
			bxBadge.textContent = devs.length + ' 台 · ' + activeCnt + ' 台活跃';

			if (!devs.length) {
				bxBody.appendChild(E('div', { class: 've-sub' }, '暂无设备流量数据'));
				return;
			}

			if (this.bandixSort === 'live') {
				devs.sort((a, b) => ((b.rx_rate || 0) + (b.tx_rate || 0)) - ((a.rx_rate || 0) + (a.tx_rate || 0)) || (b.total_bytes || 0) - (a.total_bytes || 0));
			} else {
				devs.sort((a, b) => (b.total_bytes || 0) - (a.total_bytes || 0));
			}

			const rLbl = rangeLabel(this.bandixRange);
			const thStyle = 'text-align:left;padding:7px 8px;font-size:12px;color:#64748b;font-weight:600;border-bottom:1px solid var(--ve-bd);white-space:nowrap;';
			const thR = thStyle + 'text-align:right;';

			const rows = devs.slice(0, 30).map(item => {
				const rxR = Number(item.rx_rate || 0);
				const txR = Number(item.tx_rate || 0);
				const isLive = (rxR + txR) >= 1024;
				const tdStyle = 'padding:8px;border-bottom:1px solid var(--ve-bd);vertical-align:middle;white-space:nowrap;';
				const tdR = tdStyle + 'text-align:right;font-family:monospace;font-size:12.5px;';
				return E('tr', { style: isLive ? 'background:rgba(5,150,105,.04);' : '' }, [
					E('td', { style: tdStyle + 'white-space:normal;min-width:130px;' }, [
						E('div', { style: 'font-weight:600;font-size:13px;' }, T(item.name || item.ip || item.mac || '--')),
						E('div', { class: 've-sub ve-mono' }, T([item.ip || '', item.mac ? (' · ' + item.mac) : ''].join('')))
					]),
					E('td', { style: tdR + 'color:' + (rxR >= 1024 ? '#059669;font-weight:700;' : '#94a3b8;') }, '↓ ' + fmtRate(rxR)),
					E('td', { style: tdR + 'color:' + (txR >= 1024 ? '#d97706;font-weight:700;' : '#94a3b8;') }, '↑ ' + fmtRate(txR)),
					E('td', { style: tdR + 'color:#059669;' }, fmtBytes(item.rx_bytes || 0)),
					E('td', { style: tdR + 'color:#d97706;' }, fmtBytes(item.tx_bytes || 0)),
					E('td', { style: tdR + 'font-weight:600;' }, fmtBytes(item.total_bytes || 0))
				]);
			});

			const tbl = E('table', { style: 'width:100%;border-collapse:collapse;' }, [
				E('thead', {}, [
					E('tr', {}, [
						E('th', { style: thStyle }, '设备'),
						E('th', { style: thR }, '实时下行'),
						E('th', { style: thR }, '实时上行'),
						E('th', { style: thR }, rLbl + '下行'),
						E('th', { style: thR }, rLbl + '上行'),
						E('th', { style: thR }, rLbl + '总计')
					])
				]),
				E('tbody', {}, rows)
			]);
			bxBody.appendChild(tbl);
		};

		const loadBandix = (rng, silent) => {
			if (silent && bxInFlight) return Promise.resolve();
			this.bandixRange = rng;
			Object.keys(bxRangeBtns).forEach(k => {
				bxRangeBtns[k].className = 've-seg-btn' + (k === rng ? ' active' : '');
			});
			if (!silent) {
				bxBadge.className = 've-badge info';
				bxBadge.textContent = '加载中...';
			}
			bxInFlight = true;
			const mySeq = ++bxSeq;
			return callBandixUsage(rng).then(r => {
				if (mySeq !== bxSeq) return;
				lastBandixResp = r;
				renderBandixTable(r);
			}).catch(() => {
				if (mySeq !== bxSeq) return;
				if (!silent) {
					bxBadge.className = 've-badge warn';
					bxBadge.textContent = '读取失败';
				}
			}).finally(() => {
				if (mySeq === bxSeq) bxInFlight = false;
			});
		};

		const mkBxBtn = (id, lbl) => {
			const b = E('button', {
				type: 'button',
				class: 've-seg-btn' + (this.bandixRange === id ? ' active' : ''),
				click: () => loadBandix(id, false)
			}, lbl);
			bxRangeBtns[id] = b;
			return b;
		};

		const mkSortBtn = (id, lbl) => {
			const b = E('button', {
				type: 'button',
				class: 've-seg-btn' + (this.bandixSort === id ? ' active' : ''),
				click: () => {
					this.bandixSort = id;
					Object.keys(bxSortBtns).forEach(k => {
						bxSortBtns[k].className = 've-seg-btn' + (k === id ? ' active' : '');
					});
					if (lastBandixResp) renderBandixTable(lastBandixResp);
				}
			}, lbl);
			bxSortBtns[id] = b;
			return b;
		};

		const liveToggleBtn = E('button', {
			type: 'button',
			class: 'btn cbi-button ' + (this.bandixLive ? 'cbi-button-apply' : ''),
			click: () => {
				this.bandixLive = !this.bandixLive;
				liveToggleBtn.textContent = this.bandixLive ? '实时 2s' : '已暂停';
				liveToggleBtn.className = 'btn cbi-button ' + (this.bandixLive ? 'cbi-button-apply' : '');
				if (this.bandixLive) loadBandix(this.bandixRange, true);
			}
		}, this.bandixLive ? '实时 2s' : '已暂停');

		const bandixCard = E('div', { class: 've-card' }, [
			E('div', { class: 've-head' }, [
				E('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' }, [
					E('div', { class: 've-title' }, '设备实时流量与用量'),
					bxBadge
				]),
				E('div', { style: 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;' }, [
					E('div', { class: 've-seg' }, [
						mkSortBtn('live', '按实时'),
						mkSortBtn('total', '按累计')
					]),
					E('div', { class: 've-seg' }, [
						mkBxBtn('1d', '今日'),
						mkBxBtn('7d', '近 7 天'),
						mkBxBtn('30d', '近 30 天')
					]),
					liveToggleBtn
				])
			]),
			bxBody
		]);

		loadBandix(this.bandixRange, false);
		if (this._bandixTimer) clearInterval(this._bandixTimer);
		this._bandixTimer = setInterval(() => {
			if (!this.bandixLive || this.activeTab !== 'network') return;
			if (typeof document !== 'undefined' && document.hidden) return;
			loadBandix(this.bandixRange, true);
		}, 2000);

		return E('div', { class: 've-wrap' }, [
			bandixCard,
			E('div', { class: 've-grid' }, [
			E('div', { class: 've-card' }, [
				E('div', { class: 've-head' }, [
					E('div', { class: 've-title' }, 'DNS 设置'),
					(() => { const b = E('span', { class: 've-badge ' + (d.dp_running === 1 ? 'ok' : '') }, d.dp_running === 1 ? 'dnsproxy 运行中' : '已停用'); if (this._liveRefs) this._liveRefs.nDpBadge = b; return b; })()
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
		const w24Ssid = E('input', { class: 've-inp', value: d.w24_ssid || '', placeholder: '2.4G SSID', autocomplete: 'off' });
		const w24KeyF = makePassField(d.w24_key, '2.4G 密码');
		const w5Dis = E('select', { class: 've-sel' }, [
			E('option', { value: '0', selected: d.w5_disabled !== '1' ? 'selected' : null }, '5G 开启'),
			E('option', { value: '1', selected: d.w5_disabled === '1' ? 'selected' : null }, '5G 关闭')
		]);
		const w5Ssid = E('input', { class: 've-inp', value: d.w5_ssid || '', placeholder: '5G SSID', autocomplete: 'off' });
		const w5KeyF = makePassField(d.w5_key, '5G 密码');
		const w5Ch = E('input', { class: 've-inp', value: d.w5_channel || 'auto', placeholder: 'auto / 36 / 44 / 149' });
		const hasW5b = d.w5b_exists === '1';
		const w5bDis = E('select', { class: 've-sel' }, [
			E('option', { value: '0', selected: d.w5b_disabled !== '1' ? 'selected' : null }, '9网段 Wi-Fi 开启'),
			E('option', { value: '1', selected: d.w5b_disabled === '1' ? 'selected' : null }, '9网段 Wi-Fi 关闭')
		]);
		const w5bSsid = E('input', { class: 've-inp', value: d.w5b_ssid || '', placeholder: '9网段 SSID（当前 2.4G）', autocomplete: 'off' });
		const w5bKeyF = makePassField(d.w5b_key, '9网段 密码');

		const quick24Btn = E('button', {
			class: 'btn cbi-button ' + (is24On ? '' : 'cbi-button-apply'),
			click: () => {
				quick24Btn.disabled = true;
				const nextDis = is24On ? '1' : '0';
				return callSetWifi(nextDis, w24Ssid.value, w24KeyF.inp.value, w5Dis.value, w5Ssid.value, w5KeyF.inp.value, w5Ch.value, hasW5b ? w5bDis.value : '', hasW5b ? w5bSsid.value : '', hasW5b ? w5bKeyF.inp.value : '')
					.then(r => { ui.addNotification(null, E('p', {}, T((r && r.message) || '已切换 2.4G')), 'info'); return refresh(); })
					.finally(() => { quick24Btn.disabled = false; });
			}
		}, is24On ? '关闭 2.4G' : '开启 2.4G');

		const saveWifiBtn = E('button', {
			class: 'btn cbi-button cbi-button-apply',
			click: () => {
				saveWifiBtn.disabled = true;
				return callSetWifi(d.w24_disabled || '0', w24Ssid.value, w24KeyF.inp.value, w5Dis.value, w5Ssid.value, w5KeyF.inp.value, w5Ch.value, hasW5b ? w5bDis.value : '', hasW5b ? w5bSsid.value : '', hasW5b ? w5bKeyF.inp.value : '')
					.then(r => { ui.addNotification(null, E('p', {}, T((r && r.message) || '已保存')), 'info'); return refresh(); })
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
					.then(r => { ui.addNotification(null, E('p', {}, T((r && r.message) || '已保存')), 'info'); return refresh(); })
					.finally(() => { saveFanBtn.disabled = false; });
			}
		}, '保存风扇策略');

		const ledBtn = E('button', {
			class: 'btn cbi-button',
			click: () => {
				ledBtn.disabled = true;
				return callToggleLed(d.led_on === 1 ? '0' : '1')
					.then(r => { ui.addNotification(null, E('p', {}, T((r && r.message) || '已切换')), 'info'); return refresh(); })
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
					ui.addNotification(null, E('p', {}, T('配置备份已导出')), 'info');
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
							E('div', { class: 've-sub' }, T(is24On ? '当前已开启 · ' + (d.w24_ssid || '') : '已关闭'))
						]),
						quick24Btn
					]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '2.4G SSID'), w24Ssid]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '2.4G 密码'), w24KeyF.wrap]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '5G 开关'), w5Dis]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '5G SSID'), w5Ssid]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '5G 密码'), w5KeyF.wrap]),
					E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '5G 信道'), w5Ch]),
					hasW5b ? E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '9网段 Wi-Fi 开关'), w5bDis]) : '',
					hasW5b ? E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '9网段 SSID（2.4G）'), w5bSsid]) : '',
					hasW5b ? E('div', { class: 've-row' }, [E('div', { class: 've-lbl' }, '9网段 密码'), w5bKeyF.wrap]) : '',
					E('div', { class: 've-big-toggle' }, [
						E('div', {}, [
							E('strong', {}, '校园网模式'),
							E('div', { class: 've-sub' }, ((data && data.campus && data.campus.campus_enabled === 0) ? '已关闭（家用直连，已隐藏校园网防检测面板）' : '已开启（含防检测、UA3F、看门狗与防泄漏）'))
						]),
						(() => {
							const isCampusOn = !(data && data.campus && data.campus.campus_enabled === 0);
							const btn = E('button', {
								class: 'btn cbi-button ' + (isCampusOn ? 'cbi-button-negative' : 'cbi-button-apply'),
								click: () => {
									btn.disabled = true;
									return callSetCampusEnv(isCampusOn ? '0' : '1')
										.then(r => { ui.addNotification(null, E('p', {}, T((r && r.message) || '已切换')), 'info'); return refresh(); })
										.finally(() => { btn.disabled = false; });
								}
							}, isCampusOn ? '关闭校园网模式' : '开启校园网模式');
							return btn;
						})()
					]),
					E('div', { class: 've-actions' }, [saveWifiBtn])
				]),

				E('div', { class: 've-card' }, [
					E('div', { class: 've-head' }, [
						E('div', { class: 've-title' }, '散热风扇与指示灯'),
						(() => { const b = E('span', { class: 've-badge ok' }, (d.temp_c || '--') + '°C · ' + (d.fan_rpm || '0') + ' RPM · PWM ' + (d.fan_pwm || '0')); if (this._liveRefs) this._liveRefs.hFanBadge = b; return b; })()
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
		this._lastData = data || {};
		this._liveRefs = {};
		const s = (data && data.summary) || {};
		const c = (data && data.campus) || {};
		const dn = (data && data.dns) || {};
		const dl = (data && data.daily) || {};
		const refresh = () => Promise.all([callOverview(), callPw2Panel(), callPw2Conns()]).then(res => {
			this.pw2Panel = res[1] || {};
			this.pw2Conns = res[2] || {};
			this.buildContent(res[0] || {}, container);
		});

		const campusEnvOn = c.campus_enabled !== 0;
		if (!campusEnvOn && this.activeTab === 'campus') this.activeTab = 'proxy';
		const tabDefs = [];
		if (campusEnvOn) tabDefs.push({ id: 'campus', label: '校园网防检测' });
		tabDefs.push({ id: 'proxy', label: '代理与分流' });
		tabDefs.push({ id: 'network', label: '网络与 DNS' });
		tabDefs.push({ id: 'hardware', label: '硬件与运维' });

		const tabBtns = tabDefs.map(t => E('button', {
			class: 've-tab' + (this.activeTab === t.id ? ' active' : ''),
			click: () => {
				if (t.id !== this.activeTab) this.stopConnTimer();
				this.activeTab = t.id;
				if (window.history && window.history.replaceState) {
					window.history.replaceState(null, '', '#' + t.id);
				}
				this.buildContent(this._lastData || data, container);
			}
		}, t.label));

		let bodyNode;
		if (this.activeTab === 'campus') bodyNode = this.renderCampusTab(data, refresh);
		else if (this.activeTab === 'proxy') bodyNode = this.renderProxyTab(data, refresh);
		else if (this.activeTab === 'network') bodyNode = this.renderNetworkTab(data, refresh);
		else bodyNode = this.renderHardwareTab(data, refresh);

		const devStrip = '活跃 ' + (s.active_clients || 0) + ' / 在线 ' + (s.online_clients || 0) + ' (租约 ' + (s.dhcp_clients || 0) + ')';
		const memStrip = (s.mem_total_mb > 0) ? (s.mem_avail_mb + '/' + s.mem_total_mb + ' MB') : '--';
		const modeBadge = campusEnvOn ? (c.campus_mode === 'ua3f' ? '内核 + UA3F' : '原生内核') : '家用模式';

		const wanIpEl = E('strong', {}, T(s.wan_ip || '--'));
		const wan2IpEl = E('strong', {}, T(s.wan2_ip || '--'));
		const wanUpEl = E('strong', {}, fmtUptime(s.wan_uptime, s.wan_up === 1));
		const devStripEl = E('strong', {}, devStrip);
		const tempFanEl = E('strong', {}, (dl.temp_c || '--') + '°C / ' + (dl.fan_rpm || '0') + ' RPM');
		const memStripEl = E('strong', {}, memStrip);
		const verBadgeEl = E('span', { class: 've-badge info' }, (s.ve_version && s.ve_version !== VE_VERSION) ? (VE_VERSION + '/' + s.ve_version) : VE_VERSION);
		const modeBadgeEl = E('span', { class: 've-badge ok' }, modeBadge);
		const topHasDp = dn.dp_running === 1 || dn.dp_enabled === '1';
		const topHasPw = dn.pw_enabled === '1';
		const dnsBadgeEl = E('span', { class: 've-badge ' + ((topHasDp || topHasPw) ? 'ok' : '') },
			(topHasDp && topHasPw) ? 'DoH + PW2' : (topHasPw ? 'PassWall2' : (topHasDp ? 'Dnsproxy DoH' : '直连 DNS')));

		this._liveRefs.wanIp = wanIpEl;
		this._liveRefs.wan2Ip = wan2IpEl;
		this._liveRefs.wanUptime = wanUpEl;
		this._liveRefs.devStrip = devStripEl;
		this._liveRefs.tempFan = tempFanEl;
		this._liveRefs.memStrip = memStripEl;
		this._liveRefs.verBadge = verBadgeEl;
		this._liveRefs.modeBadge = modeBadgeEl;
		this._liveRefs.dnsBadge = dnsBadgeEl;

		const autoBtn = E('button', {
			type: 'button',
			class: 'btn cbi-button ' + (this.ovAutoRefresh ? 'cbi-button-apply' : ''),
			click: () => {
				this.ovAutoRefresh = !this.ovAutoRefresh;
				autoBtn.textContent = this.ovAutoRefresh ? '自动 5s' : '已暂停';
				autoBtn.className = 'btn cbi-button ' + (this.ovAutoRefresh ? 'cbi-button-apply' : '');
				if (this.ovAutoRefresh) this.pollOverviewOnce();
			}
		}, this.ovAutoRefresh ? '自动 5s' : '已暂停');

		const root = E('div', { class: 've-app ve-wrap' }, [
			E('div', { class: 've-strip' }, [
				E('div', { class: 've-strip-items' }, [
					E('span', { class: 've-strip-kv' }, ['WAN1 ', wanIpEl]),
					E('span', { class: 've-strip-kv' }, ['WAN2 ', wan2IpEl]),
					E('span', { class: 've-strip-kv' }, ['在线 ', wanUpEl]),
					E('span', { class: 've-strip-kv', title: '活跃：近几秒有通信；在线：ARP 表已连接（含休眠）；租约：DHCP 历史分配总数' }, ['设备 ', devStripEl]),
					E('span', { class: 've-strip-kv' }, ['温控 ', tempFanEl]),
					E('span', { class: 've-strip-kv' }, ['可用内存 ', memStripEl]),
					verBadgeEl,
					modeBadgeEl,
					dnsBadgeEl
				]),
				E('div', { style: 'display:flex;gap:6px;align-items:center;' }, [
					autoBtn,
					E('button', { class: 'btn cbi-button', click: () => refresh() }, '刷新')
				])
			]),

			E('div', { class: 've-tabs' }, tabBtns),

			bodyNode
		]);

		clearEl(container);
		container.appendChild(root);
		this.ensureOverviewPoller();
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
