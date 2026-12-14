'use strict';
'require view';
'require rpc';
'require poll';
'require ui';

var callStatus = rpc.declare({ object: 'router.hub', method: 'status' });
var callTestDns = rpc.declare({ object: 'router.hub', method: 'test_dns' });
var callSetDnsproxy = rpc.declare({ object: 'router.hub', method: 'set_dnsproxy', params: ['enabled', 'port', 'upstream'] });
var callSetFan = rpc.declare({ object: 'router.hub', method: 'set_fan', params: ['preset'] });
var callTogglePw2 = rpc.declare({ object: 'router.hub', method: 'toggle_passwall2', params: ['enabled'] });
var callTogglePf = rpc.declare({ object: 'router.hub', method: 'toggle_portforward', params: ['enabled'] });
var callToggleLed = rpc.declare({ object: 'router.hub', method: 'toggle_led', params: ['enabled'] });
var callAction = rpc.declare({ object: 'router.hub', method: 'action', params: ['name'] });

function fmtUptime(sec) {
	sec = Number(sec || 0);
	var d = Math.floor(sec / 86400);
	var h = Math.floor((sec % 86400) / 3600);
	var m = Math.floor((sec % 3600) / 60);
	if (d > 0) return d + '天 ' + h + '小时 ' + m + '分';
	if (h > 0) return h + '小时 ' + m + '分';
	return m + '分钟';
}

function fmtMB(kb) {
	return Math.round(Number(kb || 0) / 1024);
}

function fmtRate(bps) {
	if (!bps || bps < 0) return '0 KB/s';
	if (bps >= 1048576) return (bps / 1048576).toFixed(2) + ' MB/s';
	return (bps / 1024).toFixed(1) + ' KB/s';
}

function guessIcon(name) {
	var n = (name || '').toLowerCase();
	if (n.indexOf('iphone') >= 0 || n.indexOf('oneplus') >= 0 || n.indexOf('oppo') >= 0 || n.indexOf('honor') >= 0 || n.indexOf('hana') >= 0) return '📱';
	if (n.indexOf('ipad') >= 0 || n.indexOf('pad') >= 0) return '📟';
	if (n.indexOf('desktop') >= 0 || n.indexOf('win') >= 0 || n.indexOf('mac') >= 0 || n.indexOf('pc') >= 0) return '💻';
	return '🔌';
}

return view.extend({
	load: function() {
		return callStatus();
	},

	render: function(st) {
		var style = E('style', {}, [
			'.zte-wrap { max-width: 1120px; margin: 0 auto; font-family: var(--font, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif); --zte-blue: #1677ff; --zte-blue-soft: rgba(22,119,255,0.12); --zte-green: #16a34a; --zte-green-soft: rgba(22,163,74,0.14); }',
			'.zte-nav { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 18px; padding: 14px 20px; border-radius: 16px; background: var(--card-bg-color, rgba(255,255,255,0.05)); border: 1px solid var(--border-color, rgba(128,128,128,0.2)); }',
			'.zte-brand { display: flex; align-items: center; gap: 10px; }',
			'.zte-logo { width: 34px; height: 34px; border-radius: 10px; background: linear-gradient(135deg, #1677ff, #38bdf8); color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 13px; letter-spacing: .5px; }',
			'.zte-btitle { font-size: 16px; font-weight: 700; line-height: 1.2; }',
			'.zte-bsub { font-size: 12px; opacity: .68; }',
			'.zte-tabs { display: flex; gap: 6px; flex-wrap: wrap; }',
			'.zte-tab { padding: 7px 16px; border-radius: 999px; border: 1px solid transparent; background: transparent; color: inherit; font-size: 13px; font-weight: 600; cursor: pointer; opacity: .75; transition: .18s; }',
			'.zte-tab:hover { opacity: 1; background: var(--zte-blue-soft); }',
			'.zte-tab.active { opacity: 1; background: var(--zte-blue); color: #fff; }',
			'.zte-panel { display: none; flex-direction: column; gap: 16px; }',
			'.zte-panel.active { display: flex; }',
			'.zte-hero { border-radius: 18px; padding: 24px 22px; background: linear-gradient(135deg, rgba(22,119,255,0.10), rgba(56,189,248,0.05)); border: 1px solid rgba(22,119,255,0.22); }',
			'.zte-topo { display: grid; grid-template-columns: 1fr auto 1.15fr auto 1fr; align-items: center; gap: 12px; }',
			'@media (max-width: 780px) { .zte-topo { grid-template-columns: 1fr; } .zte-line { display: none; } }',
			'.zte-node { background: var(--card-bg-color, rgba(255,255,255,0.06)); border: 1px solid var(--border-color, rgba(128,128,128,0.22)); border-radius: 14px; padding: 16px; text-align: center; cursor: pointer; transition: .18s; }',
			'.zte-node:hover { border-color: var(--zte-blue); transform: translateY(-1px); }',
			'.zte-node-ico { font-size: 28px; margin-bottom: 6px; }',
			'.zte-node-name { font-size: 14px; font-weight: 700; }',
			'.zte-node-meta { font-size: 12px; opacity: .74; margin-top: 4px; }',
			'.zte-line { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 96px; }',
			'.zte-dash { width: 100%; height: 2px; background: repeating-linear-gradient(90deg, var(--zte-blue) 0 6px, transparent 6px 12px); opacity: .75; }',
			'.zte-speed { font-size: 11px; font-weight: 600; color: var(--zte-blue); white-space: nowrap; }',
			'.zte-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 5px; }',
			'.zte-dot-ok { background: var(--zte-green); box-shadow: 0 0 6px var(--zte-green); }',
			'.zte-dot-off { background: #ef4444; }',
			'.zte-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px; }',
			'.zte-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 16px; }',
			'.zte-card { background: var(--card-bg-color, rgba(255,255,255,0.05)); border: 1px solid var(--border-color, rgba(128,128,128,0.2)); border-radius: 16px; padding: 18px 20px; display: flex; flex-direction: column; gap: 12px; }',
			'.zte-card-hd { display: flex; align-items: center; justify-content: space-between; gap: 8px; }',
			'.zte-card-title { font-size: 15px; font-weight: 700; margin: 0; }',
			'.zte-tile { background: var(--card-bg-color, rgba(255,255,255,0.05)); border: 1px solid var(--border-color, rgba(128,128,128,0.2)); border-radius: 14px; padding: 16px; display: flex; align-items: center; justify-content: space-between; gap: 10px; }',
			'.zte-switch { position: relative; width: 44px; height: 24px; border-radius: 999px; border: none; background: rgba(128,128,128,0.35); cursor: pointer; transition: .2s; flex-shrink: 0; }',
			'.zte-switch::after { content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: #fff; transition: .2s; }',
			'.zte-switch.on { background: var(--zte-blue); }',
			'.zte-switch.on::after { left: 23px; }',
			'.zte-pill { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }',
			'.zte-ok { background: var(--zte-green-soft); color: var(--zte-green); }',
			'.zte-off { background: rgba(239,68,68,0.14); color: #ef4444; }',
			'.zte-seg { display: flex; flex-wrap: wrap; gap: 8px; }',
			'.zte-btn { padding: 7px 14px; border-radius: 10px; border: 1px solid var(--border-color, rgba(128,128,128,0.3)); background: transparent; color: inherit; font-size: 13px; cursor: pointer; transition: .15s; }',
			'.zte-btn:hover { border-color: var(--zte-blue); color: var(--zte-blue); }',
			'.zte-btn-pri { background: var(--zte-blue); border-color: var(--zte-blue); color: #fff; font-weight: 600; }',
			'.zte-btn-pri:hover { opacity: .9; color: #fff; }',
			'.zte-btn-act { background: var(--zte-blue-soft); border-color: var(--zte-blue); color: var(--zte-blue); font-weight: 700; }',
			'.zte-input { width: 100%; box-sizing: border-box; padding: 9px 12px; border-radius: 10px; border: 1px solid var(--border-color, rgba(128,128,128,0.3)); background: var(--bg, transparent); color: inherit; font-size: 13px; }',
			'.zte-label { font-size: 12px; opacity: .74; }',
			'.zte-bar-bg { width: 100%; height: 8px; border-radius: 999px; background: rgba(128,128,128,0.2); overflow: hidden; margin-top: 6px; }',
			'.zte-bar-fg { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #1677ff, #38bdf8); transition: width .3s; }',
			'.zte-client { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border-color, rgba(128,128,128,0.18)); background: var(--bg-rail, rgba(128,128,128,0.04)); }',
			'.zte-client-l { display: flex; align-items: center; gap: 12px; min-width: 0; }',
			'.zte-client-name { font-size: 14px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
			'.zte-client-sub { font-size: 12px; opacity: .7; font-family: monospace; }'
		].join('\n'));

		var activeTab = 'home';
		var tabBtns = {};
		var panels = {};
		function switchTab(id) {
			activeTab = id;
			Object.keys(tabBtns).forEach(function(k) {
				tabBtns[k].className = 'zte-tab' + (k === id ? ' active' : '');
				panels[k].className = 'zte-panel' + (k === id ? ' active' : '');
			});
		}

		var elBrandSub = E('div', { 'class': 'zte-bsub' });
		var elWanMeta = E('div', { 'class': 'zte-node-meta' });
		var elWanStatus = E('div', { 'class': 'zte-node-name' });
		var elRouterMeta = E('div', { 'class': 'zte-node-meta' });
		var elClientCount = E('div', { 'class': 'zte-node-name' });
		var elClientMeta = E('div', { 'class': 'zte-node-meta' });
		var elRxSpeed = E('div', { 'class': 'zte-speed' }, '↓ 0 KB/s');
		var elTxSpeed = E('div', { 'class': 'zte-speed' }, '↑ 0 KB/s');

		var swDns = E('button', { 'class': 'zte-switch' });
		var swPw2 = E('button', { 'class': 'zte-switch' });
		var swPf = E('button', { 'class': 'zte-switch' });
		var swLed = E('button', { 'class': 'zte-switch' });
		var elDnsTileSub = E('div', { 'class': 'zte-label' });
		var elPw2TileSub = E('div', { 'class': 'zte-label' });
		var elLedTileSub = E('div', { 'class': 'zte-label' });

		var fanBtnsHome = {};
		var fanBtnsSys = {};

		var elClientList = E('div', { 'style': 'display:flex;flex-direction:column;gap:10px;' });
		var elClientSearch = E('input', { 'class': 'zte-input', 'type': 'text', 'placeholder': '搜索设备名、IP 或 MAC...' });

		var elDnsPill = E('span', { 'class': 'zte-pill' });
		var elDnsPort = E('input', { 'class': 'zte-input', 'type': 'number', 'value': st.dnsproxy_port || '5453' });
		var elDnsUpstream = E('input', { 'class': 'zte-input', 'type': 'text', 'value': st.dnsproxy_upstream || '' });
		var elDnsResult = E('div', { 'class': 'zte-label' });
		var elPw2Pill = E('span', { 'class': 'zte-pill' });
		var elPw2Note = E('div', { 'class': 'zte-label' });

		var elCpuVal = E('div', { 'style': 'font-size:20px;font-weight:700;' });
		var elEthVal = E('div', { 'style': 'font-size:20px;font-weight:700;' });
		var elRpmVal = E('div', { 'style': 'font-size:20px;font-weight:700;' });
		var elPwmVal = E('div', { 'style': 'font-size:20px;font-weight:700;' });
		var elMemText = E('div', { 'class': 'zte-label' });
		var elMemBar = E('div', { 'class': 'zte-bar-fg' });
		var elSwapText = E('div', { 'class': 'zte-label' });
		var elSwapBar = E('div', { 'class': 'zte-bar-fg' });

		var currentSt = st;
		var prevRx = Number(st.wan_rx || 0);
		var prevTx = Number(st.wan_tx || 0);
		var prevTs = Date.now();

		function renderClients(clients) {
			var q = (elClientSearch.value || '').trim().toLowerCase();
			var arr = (clients || []).slice().sort(function(a, b) {
				return (b.active || 0) - (a.active || 0);
			});
			elClientList.innerHTML = '';
			var shown = 0;
			arr.forEach(function(c) {
				var hay = ((c.name || '') + ' ' + (c.ip || '') + ' ' + (c.mac || '')).toLowerCase();
				if (q && hay.indexOf(q) < 0) return;
				shown++;
				elClientList.appendChild(E('div', { 'class': 'zte-client' }, [
					E('div', { 'class': 'zte-client-l' }, [
						E('span', { 'style': 'font-size:22px;' }, guessIcon(c.name)),
						E('div', { 'style': 'min-width:0;' }, [
							E('div', { 'class': 'zte-client-name' }, c.name || '未知设备'),
							E('div', { 'class': 'zte-client-sub' }, c.ip + '  ·  ' + c.mac)
						])
					]),
					E('span', { 'class': 'zte-pill ' + (c.active ? 'zte-ok' : 'zte-off') }, c.active ? '活跃' : '租约')
				]));
			});
			if (shown === 0) {
				elClientList.appendChild(E('div', { 'class': 'zte-label', 'style': 'padding:12px 0;' }, '没有匹配的终端设备'));
			}
		}

		elClientSearch.addEventListener('input', function() {
			renderClients(currentSt.clients);
		});

		function updateUI(s) {
			var now = Date.now();
			var dt = (now - prevTs) / 1000;
			var curRx = Number(s.wan_rx || 0);
			var curTx = Number(s.wan_tx || 0);
			if (dt > 0.5 && curRx >= prevRx && curTx >= prevTx) {
				elRxSpeed.textContent = '↓ ' + fmtRate((curRx - prevRx) / dt);
				elTxSpeed.textContent = '↑ ' + fmtRate((curTx - prevTx) / dt);
			}
			prevRx = curRx; prevTx = curTx; prevTs = now;
			currentSt = s;

			elBrandSub.textContent = 'GL-MT3600BE · 已运行 ' + fmtUptime(s.uptime) + ' · 负载 ' + s.load1;

			elWanStatus.innerHTML = '';
			elWanStatus.appendChild(E('span', { 'class': 'zte-dot ' + (s.wan_up ? 'zte-dot-ok' : 'zte-dot-off') }));
			elWanStatus.appendChild(document.createTextNode(s.wan_up ? '互联网已连接' : '互联网未连接'));
			elWanMeta.textContent = 'WAN IP: ' + (s.wan_ip || '--');

			var cpuC = (Number(s.cpu_temp) / 1000).toFixed(1);
			var ethC = (Number(s.eth_temp) / 1000).toFixed(1);
			elRouterMeta.textContent = 'CPU ' + cpuC + '℃ · 风扇 ' + s.rpm + ' RPM';

			var clients = s.clients || [];
			var activeCnt = clients.filter(function(c) { return c.active; }).length;
			elClientCount.textContent = activeCnt + ' 台活跃终端';
			elClientMeta.textContent = '共 ' + clients.length + ' 条 DHCP 租约 · 点击管理';

			swDns.className = 'zte-switch' + (s.dnsproxy_enabled === '1' ? ' on' : '');
			elDnsTileSub.textContent = s.dnsproxy_running ? ('DoH 运行中 :' + s.dnsproxy_port) : '已停用';

			swPw2.className = 'zte-switch' + (s.pw2_enabled === '1' ? ' on' : '');
			elPw2TileSub.textContent = s.pw2_enabled === '1' ? '已开启' : (s.xray_exists ? '已关闭（Xray 就绪）' : '未装 Xray');

			swPf.className = 'zte-switch' + (s.pf_enabled === '1' ? ' on' : '');

			swLed.className = 'zte-switch' + (s.led_on ? ' on' : '');
			elLedTileSub.textContent = s.led_on ? '蓝灯常亮' : '夜间已熄灯';

			var activeFan = s.fan_mode;
			if (s.fan_mode === 'manual') activeFan = Number(s.fan_manual) >= 150 ? 'cool' : 'quiet';
			[fanBtnsHome, fanBtnsSys].forEach(function(grp) {
				Object.keys(grp).forEach(function(k) {
					grp[k].className = 'zte-btn' + (k === activeFan ? ' zte-btn-act' : '');
				});
			});

			elDnsPill.className = 'zte-pill ' + (s.dnsproxy_running ? 'zte-ok' : 'zte-off');
			elDnsPill.textContent = s.dnsproxy_running ? ('运行中 :' + s.dnsproxy_port) : '已停止';

			elPw2Pill.className = 'zte-pill ' + (s.pw2_enabled === '1' ? 'zte-ok' : 'zte-off');
			elPw2Pill.textContent = s.pw2_enabled === '1' ? '运行中' : '已关闭';
			elPw2Note.textContent = s.xray_exists ? 'Xray 核心已就绪（已启用 64MiB 内存保护 + nftables）。' : '尚未检测到 /usr/bin/xray。';

			elCpuVal.textContent = cpuC + ' ℃';
			elEthVal.textContent = ethC + ' ℃';
			elRpmVal.textContent = s.rpm + ' RPM';
			elPwmVal.textContent = Math.round(Number(s.pwm) * 100 / 255) + ' %';

			var memTotal = fmtMB(s.mem_total);
			var memUsed = Math.max(0, memTotal - fmtMB(s.mem_avail));
			var memPct = memTotal > 0 ? Math.min(100, Math.round(memUsed * 100 / memTotal)) : 0;
			elMemText.textContent = '物理内存：' + memUsed + ' MB / ' + memTotal + ' MB (' + memPct + '%)';
			elMemBar.style.width = memPct + '%';

			var swTotal = fmtMB(s.swap_total);
			var swUsed = Math.max(0, swTotal - fmtMB(s.swap_free));
			var swPct = swTotal > 0 ? Math.min(100, Math.round(swUsed * 100 / swTotal)) : 0;
			elSwapText.textContent = 'ZRAM 交换区：' + swUsed + ' MB / ' + swTotal + ' MB (' + swPct + '%)';
			elSwapBar.style.width = swPct + '%';

			renderClients(clients);
		}

		function refreshNow() {
			return callStatus().then(updateUI);
		}

		swDns.addEventListener('click', function() {
			var next = currentSt.dnsproxy_enabled === '1' ? 0 : 1;
			callSetDnsproxy(next, Number(elDnsPort.value) || 5453, elDnsUpstream.value.trim()).then(function(res) {
				if (res && res.ok === false) ui.addNotification(null, E('p', res.error), 'warning');
				else ui.addNotification(null, E('p', next ? 'DNSProxy 已开启' : 'DNSProxy 已关闭'), 'info');
				return refreshNow();
			});
		});

		swPw2.addEventListener('click', function() {
			var next = currentSt.pw2_enabled === '1' ? 0 : 1;
			callTogglePw2(next).then(function(res) {
				if (res && res.ok === false) ui.addNotification(null, E('p', res.error), 'warning');
				else ui.addNotification(null, E('p', next ? 'PassWall2 已开启' : 'PassWall2 已关闭'), 'info');
				return refreshNow();
			});
		});

		swPf.addEventListener('click', function() {
			var next = currentSt.pf_enabled === '1' ? 0 : 1;
			callTogglePf(next).then(function() {
				ui.addNotification(null, E('p', next ? '端口转发 16873 已开启' : '端口转发 16873 已关闭'), 'info');
				return refreshNow();
			});
		});

		swLed.addEventListener('click', function() {
			var next = currentSt.led_on ? 0 : 1;
			callToggleLed(next).then(function() {
				ui.addNotification(null, E('p', next ? '机身指示灯已恢复' : '夜间模式：机身指示灯已熄灭'), 'info');
				return refreshNow();
			});
		});

		function makeFanGroup(store) {
			var defs = [
				['auto', '自动停转 (70℃)'],
				['auto_curve', '线性温控'],
				['quiet', '静音 25%'],
				['cool', '强冷 80%']
			];
			return E('div', { 'class': 'zte-seg' }, defs.map(function(d) {
				var b = E('button', {
					'class': 'zte-btn',
					'click': function() {
						callSetFan(d[0]).then(function() {
							ui.addNotification(null, E('p', '风扇已切换：' + d[1]), 'info');
							return refreshNow();
						});
					}
				}, d[1]);
				store[d[0]] = b;
				return b;
			}));
		}

		// Tab 1: Home (ZTE Topology + Quick Tiles)
		panels.home = E('div', { 'class': 'zte-panel active' }, [
			E('div', { 'class': 'zte-hero' }, [
				E('div', { 'class': 'zte-topo' }, [
					E('div', { 'class': 'zte-node', 'click': function() { switchTab('dns'); } }, [
						E('div', { 'class': 'zte-node-ico' }, '🌐'),
						elWanStatus,
						elWanMeta
					]),
					E('div', { 'class': 'zte-line' }, [
						elRxSpeed,
						E('div', { 'class': 'zte-dash' }),
						elTxSpeed
					]),
					E('div', { 'class': 'zte-node', 'click': function() { switchTab('sys'); } }, [
						E('div', { 'class': 'zte-node-ico' }, '📡'),
						E('div', { 'class': 'zte-node-name' }, 'GL-MT3600BE (Wi-Fi 7)'),
						elRouterMeta
					]),
					E('div', { 'class': 'zte-line' }, [
						E('div', { 'class': 'zte-speed' }, '2.5G / Wi-Fi 7'),
						E('div', { 'class': 'zte-dash' }),
						E('div', { 'class': 'zte-label' }, '192.168.8.1')
					]),
					E('div', { 'class': 'zte-node', 'click': function() { switchTab('clients'); } }, [
						E('div', { 'class': 'zte-node-ico' }, '📱'),
						elClientCount,
						elClientMeta
					])
				])
			]),
			E('div', { 'class': 'zte-grid' }, [
				E('div', { 'class': 'zte-tile' }, [
					E('div', {}, [ E('div', { 'style': 'font-weight:700;font-size:14px;' }, 'DoH 加密解析'), elDnsTileSub ]),
					swDns
				]),
				E('div', { 'class': 'zte-tile' }, [
					E('div', {}, [ E('div', { 'style': 'font-weight:700;font-size:14px;' }, 'PassWall2 代理'), elPw2TileSub ]),
					swPw2
				]),
				E('div', { 'class': 'zte-tile' }, [
					E('div', {}, [ E('div', { 'style': 'font-weight:700;font-size:14px;' }, '端口转发 16873'), E('div', { 'class': 'zte-label' }, '→ 192.168.8.120') ]),
					swPf
				]),
				E('div', { 'class': 'zte-tile' }, [
					E('div', {}, [ E('div', { 'style': 'font-weight:700;font-size:14px;' }, '机身状态灯'), elLedTileSub ]),
					swLed
				])
			]),
			E('div', { 'class': 'zte-card' }, [
				E('div', { 'class': 'zte-card-hd' }, [
					E('h3', { 'class': 'zte-card-title' }, '风扇温控快捷切换'),
					E('span', { 'class': 'zte-label' }, '默认 70℃ 以下完全停转')
				]),
				makeFanGroup(fanBtnsHome)
			])
		]);

		// Tab 2: Clients
		panels.clients = E('div', { 'class': 'zte-panel' }, [
			E('div', { 'class': 'zte-card' }, [
				E('div', { 'class': 'zte-card-hd' }, [
					E('h3', { 'class': 'zte-card-title' }, '终端设备管理'),
					E('button', { 'class': 'zte-btn', 'click': refreshNow }, '刷新列表')
				]),
				elClientSearch,
				elClientList
			])
		]);

		// Tab 3: DNS & Proxy
		panels.dns = E('div', { 'class': 'zte-panel' }, [
			E('div', { 'class': 'zte-grid-2' }, [
				E('div', { 'class': 'zte-card' }, [
					E('div', { 'class': 'zte-card-hd' }, [
						E('h3', { 'class': 'zte-card-title' }, 'DNSProxy (DoH) 设置'),
						elDnsPill
					]),
					E('div', {}, [ E('div', { 'class': 'zte-label', 'style': 'margin-bottom:5px;' }, 'DoH / DoT 上游地址'), elDnsUpstream ]),
					E('div', {}, [ E('div', { 'class': 'zte-label', 'style': 'margin-bottom:5px;' }, '本地监听端口（默认 5453，已禁用 53 防冲突）'), elDnsPort ]),
					E('div', { 'class': 'zte-seg' }, [
						E('button', {
							'class': 'zte-btn zte-btn-pri',
							'click': function(ev) {
								var b = ev.target; b.disabled = true;
								callSetDnsproxy(currentSt.dnsproxy_enabled === '1' ? 1 : 0, Number(elDnsPort.value) || 5453, elDnsUpstream.value.trim())
									.then(function(res) {
										if (res && res.ok === false) ui.addNotification(null, E('p', res.error), 'warning');
										else ui.addNotification(null, E('p', 'DNSProxy 配置已保存生效'), 'info');
										return refreshNow();
									}).finally(function() { b.disabled = false; });
							}
						}, '保存并生效'),
						E('button', {
							'class': 'zte-btn',
							'click': function(ev) {
								var b = ev.target; b.disabled = true;
								elDnsResult.textContent = '正在测试解析 baidu.com ...';
								callTestDns().then(function(res) {
									elDnsResult.textContent = (res && res.ok) ? ('解析成功（' + res.ms + ' ms）：' + res.ips) : ((res && res.error) || '解析失败');
								}).finally(function() { b.disabled = false; });
							}
						}, '测试解析'),
						E('button', {
							'class': 'zte-btn',
							'click': function() {
								callAction('flush_dns').then(function() {
									ui.addNotification(null, E('p', '已清空 DNS 缓存'), 'info');
								});
							}
						}, '清空缓存')
					]),
					elDnsResult
				]),
				E('div', { 'class': 'zte-card' }, [
					E('div', { 'class': 'zte-card-hd' }, [
						E('h3', { 'class': 'zte-card-title' }, 'PassWall2 代理控制'),
						elPw2Pill
					]),
					elPw2Note,
					E('div', { 'class': 'zte-seg' }, [
						E('button', {
							'class': 'zte-btn zte-btn-pri',
							'click': function() { swPw2.click(); }
						}, '切换开关'),
						E('a', { 'class': 'zte-btn', 'style': 'text-decoration:none;', 'href': L.url('admin/services/passwall2') }, '打开 PassWall2 详细设置')
					])
				])
			])
		]);

		// Tab 4: System & Cooling
		panels.sys = E('div', { 'class': 'zte-panel' }, [
			E('div', { 'class': 'zte-grid-2' }, [
				E('div', { 'class': 'zte-card' }, [
					E('h3', { 'class': 'zte-card-title' }, '温度与散热控制'),
					E('div', { 'class': 'zte-grid' }, [
						E('div', {}, [ E('div', { 'class': 'zte-label' }, 'CPU 温度'), elCpuVal ]),
						E('div', {}, [ E('div', { 'class': 'zte-label' }, '2.5G 网口温度'), elEthVal ]),
						E('div', {}, [ E('div', { 'class': 'zte-label' }, '风扇转速'), elRpmVal ]),
						E('div', {}, [ E('div', { 'class': 'zte-label' }, 'PWM 占空比'), elPwmVal ])
					]),
					makeFanGroup(fanBtnsSys)
				]),
				E('div', { 'class': 'zte-card' }, [
					E('h3', { 'class': 'zte-card-title' }, '内存健康与常用维护'),
					E('div', {}, [ elMemText, E('div', { 'class': 'zte-bar-bg' }, [ elMemBar ]) ]),
					E('div', {}, [ elSwapText, E('div', { 'class': 'zte-bar-bg' }, [ elSwapBar ]) ]),
					E('div', { 'class': 'zte-seg' }, [
						E('button', {
							'class': 'zte-btn',
							'click': function() {
								callAction('drop_caches').then(function() {
									ui.addNotification(null, E('p', '已释放系统页缓存'), 'info');
									return refreshNow();
								});
							}
						}, '一键释放缓存'),
						E('button', {
							'class': 'zte-btn',
							'click': function() {
								callAction('reload_firewall').then(function() {
									ui.addNotification(null, E('p', '防火墙已重载'), 'info');
								});
							}
						}, '重载防火墙'),
						E('a', { 'class': 'zte-btn', 'style': 'text-decoration:none;', 'href': L.url('admin/dashboard') }, '返回 Vantage 仪表盘')
					])
				])
			])
		]);

		var navTabs = [
			['home', '网络状态'],
			['clients', '终端管理'],
			['dns', 'DNS 与代理'],
			['sys', '路由设置']
		].map(function(t) {
			var b = E('button', {
				'class': 'zte-tab' + (t[0] === 'home' ? ' active' : ''),
				'click': function() { switchTab(t[0]); }
			}, t[1]);
			tabBtns[t[0]] = b;
			return b;
		});

		updateUI(st);
		poll.add(refreshNow, 3);

		return E('div', { 'class': 'zte-wrap' }, [
			style,
			E('div', { 'class': 'zte-nav' }, [
				E('div', { 'class': 'zte-brand' }, [
					E('div', { 'class': 'zte-logo' }, 'WRT'),
					E('div', {}, [
						E('div', { 'class': 'zte-btitle' }, '快捷控制台'),
						elBrandSub
					])
				]),
				E('div', { 'class': 'zte-tabs' }, navTabs.concat([
					E('a', { 'class': 'zte-tab', 'style': 'text-decoration:none;border-color:var(--zte-blue);color:var(--zte-blue);opacity:1;', 'href': '/zte/' }, '独立中兴全屏版 ↗')
				]))
			]),
			panels.home,
			panels.clients,
			panels.dns,
			panels.sys
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
