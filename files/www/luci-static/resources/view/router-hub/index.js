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

return view.extend({
	load: function() {
		return callStatus();
	},

	render: function(st) {
		var style = E('style', {}, [
			'.rh-wrap { max-width: 1180px; margin: 0 auto; font-family: var(--font, system-ui, sans-serif); }',
			'.rh-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }',
			'.rh-title { font-size: 20px; font-weight: 700; margin: 0; }',
			'.rh-sub { font-size: 13px; opacity: .72; margin-top: 2px; }',
			'.rh-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 16px; }',
			'.rh-card { background: var(--card-bg-color, rgba(255,255,255,0.04)); border: 1px solid var(--border-color, rgba(128,128,128,0.22)); border-radius: 12px; padding: 18px 20px; box-shadow: var(--card-box-shadow, none); display: flex; flex-direction: column; gap: 14px; }',
			'.rh-card-hd { display: flex; align-items: center; justify-content: space-between; gap: 8px; }',
			'.rh-card-title { font-size: 15px; font-weight: 600; margin: 0; }',
			'.rh-pill { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }',
			'.rh-ok { background: var(--accent-soft, rgba(34,197,94,0.16)); color: var(--accent-text, #22c55e); }',
			'.rh-off { background: var(--err-soft, rgba(239,68,68,0.15)); color: var(--err-text, #ef4444); }',
			'.rh-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }',
			'.rh-field { display: flex; flex-direction: column; gap: 5px; }',
			'.rh-label { font-size: 12px; opacity: .78; }',
			'.rh-input { width: 100%; box-sizing: border-box; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--border-color, rgba(128,128,128,0.3)); background: var(--bg, transparent); color: inherit; font-size: 13px; }',
			'.rh-btns { display: flex; flex-wrap: wrap; gap: 8px; }',
			'.rh-btn { padding: 7px 13px; border-radius: 8px; border: 1px solid var(--btn-border-color, var(--border-color, rgba(128,128,128,0.3))); background: transparent; color: inherit; font-size: 13px; cursor: pointer; transition: .15s; }',
			'.rh-btn:hover { border-color: var(--accent, #3b82f6); color: var(--accent, #3b82f6); }',
			'.rh-btn-pri { background: var(--accent, #3b82f6); border-color: var(--accent, #3b82f6); color: var(--accent-ink, #fff); }',
			'.rh-btn-pri:hover { opacity: .9; color: var(--accent-ink, #fff); }',
			'.rh-btn-act { background: var(--accent-soft, rgba(59,130,246,0.18)); border-color: var(--accent, #3b82f6); color: var(--accent-text, #3b82f6); font-weight: 600; }',
			'.rh-metrics { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }',
			'.rh-mbox { padding: 10px 12px; border-radius: 8px; border: 1px solid var(--border-color, rgba(128,128,128,0.18)); background: var(--bg-rail, rgba(128,128,128,0.05)); }',
			'.rh-mval { font-size: 18px; font-weight: 700; margin-top: 2px; }',
			'.rh-bar-bg { width: 100%; height: 8px; border-radius: 999px; background: rgba(128,128,128,0.2); overflow: hidden; margin-top: 6px; }',
			'.rh-bar-fg { height: 100%; border-radius: 999px; background: var(--accent, #3b82f6); transition: width .3s; }',
			'.rh-note { font-size: 12px; opacity: .75; line-height: 1.5; }',
			'.rh-links { display: flex; flex-wrap: wrap; gap: 8px; }',
			'.rh-link { font-size: 12px; padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border-color, rgba(128,128,128,0.25)); text-decoration: none; color: inherit; }',
			'.rh-link:hover { border-color: var(--accent, #3b82f6); color: var(--accent, #3b82f6); }'
		].join('\n'));

		var elUptime = E('div', { 'class': 'rh-sub' });
		var elDnsPill = E('span', { 'class': 'rh-pill' });
		var elDnsEnabled = E('input', { 'type': 'checkbox', 'checked': st.dnsproxy_enabled === '1' ? 'checked' : null });
		var elDnsPort = E('input', { 'class': 'rh-input', 'type': 'number', 'value': st.dnsproxy_port || '5453' });
		var elDnsUpstream = E('input', { 'class': 'rh-input', 'type': 'text', 'value': st.dnsproxy_upstream || '' });
		var elDnsResult = E('div', { 'class': 'rh-note' });

		var elFanPill = E('span', { 'class': 'rh-pill' });
		var elCpuTemp = E('div', { 'class': 'rh-mval' });
		var elEthTemp = E('div', { 'class': 'rh-mval' });
		var elFanRpm = E('div', { 'class': 'rh-mval' });
		var elFanPwm = E('div', { 'class': 'rh-mval' });
		var fanBtns = {};

		var elMemText = E('div', { 'class': 'rh-label' });
		var elMemBar = E('div', { 'class': 'rh-bar-fg' });
		var elSwapText = E('div', { 'class': 'rh-label' });
		var elSwapBar = E('div', { 'class': 'rh-bar-fg' });
		var elPw2Pill = E('span', { 'class': 'rh-pill' });
		var elPw2Btn = E('button', { 'class': 'rh-btn' });
		var elPw2Note = E('div', { 'class': 'rh-note' });

		var elPfPill = E('span', { 'class': 'rh-pill' });
		var elPfBtn = E('button', { 'class': 'rh-btn' });

		var currentSt = st;

		function updateUI(s) {
			currentSt = s;
			elUptime.textContent = 'GL-MT3600BE · 已运行 ' + fmtUptime(s.uptime) + ' · 负载 ' + s.load1;

			elDnsPill.className = 'rh-pill ' + (s.dnsproxy_running ? 'rh-ok' : 'rh-off');
			elDnsPill.textContent = s.dnsproxy_running ? ('运行中 :' + s.dnsproxy_port) : '已停止';

			elFanPill.className = 'rh-pill ' + (s.fan_running ? 'rh-ok' : 'rh-off');
			elFanPill.textContent = s.fan_running ? ('模式: ' + s.fan_mode) : '未运行';
			elCpuTemp.textContent = (Number(s.cpu_temp) / 1000).toFixed(1) + ' ℃';
			elEthTemp.textContent = (Number(s.eth_temp) / 1000).toFixed(1) + ' ℃';
			elFanRpm.textContent = s.rpm + ' RPM';
			elFanPwm.textContent = Math.round(Number(s.pwm) * 100 / 255) + ' %';

			var activeFan = s.fan_mode;
			if (s.fan_mode === 'manual') {
				activeFan = Number(s.fan_manual) >= 150 ? 'cool' : 'quiet';
			}
			Object.keys(fanBtns).forEach(function(k) {
				fanBtns[k].className = 'rh-btn' + (k === activeFan ? ' rh-btn-act' : '');
			});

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

			var pwOn = s.pw2_enabled === '1';
			elPw2Pill.className = 'rh-pill ' + (pwOn ? 'rh-ok' : 'rh-off');
			elPw2Pill.textContent = pwOn ? '已开启' : '已关闭';
			elPw2Btn.textContent = pwOn ? '关闭 PassWall2' : '开启 PassWall2';
			elPw2Note.textContent = s.xray_exists ? 'Xray 核心已就绪，可直接启停。' : '提示：尚未检测到 /usr/bin/xray，请先在 PassWall2 → 组件更新 下载 Xray。';

			var pfOn = s.pf_enabled === '1';
			elPfPill.className = 'rh-pill ' + (pfOn ? 'rh-ok' : 'rh-off');
			elPfPill.textContent = pfOn ? '已开启' : '已关闭';
			elPfBtn.textContent = pfOn ? '关闭转发' : '开启转发';
		}

		function refreshNow() {
			return callStatus().then(updateUI);
		}

		function makeFanBtn(key, label) {
			var b = E('button', {
				'class': 'rh-btn',
				'click': function() {
					b.disabled = true;
					callSetFan(key).then(function() {
						ui.addNotification(null, E('p', '风扇模式已切换为：' + label), 'info');
						return refreshNow();
					}).finally(function() { b.disabled = false; });
				}
			}, label);
			fanBtns[key] = b;
			return b;
		}

		elPw2Btn.addEventListener('click', function() {
			var next = currentSt.pw2_enabled === '1' ? 0 : 1;
			elPw2Btn.disabled = true;
			callTogglePw2(next).then(function(res) {
				if (res && res.ok === false) {
					ui.addNotification(null, E('p', res.error || '操作失败'), 'warning');
				} else {
					ui.addNotification(null, E('p', next ? 'PassWall2 已开启' : 'PassWall2 已关闭'), 'info');
				}
				return refreshNow();
			}).finally(function() { elPw2Btn.disabled = false; });
		});

		elPfBtn.addEventListener('click', function() {
			var next = currentSt.pf_enabled === '1' ? 0 : 1;
			elPfBtn.disabled = true;
			callTogglePf(next).then(function() {
				ui.addNotification(null, E('p', next ? '端口转发 16873 已开启' : '端口转发 16873 已关闭'), 'info');
				return refreshNow();
			}).finally(function() { elPfBtn.disabled = false; });
		});

		var dnsCard = E('div', { 'class': 'rh-card' }, [
			E('div', { 'class': 'rh-card-hd' }, [
				E('h3', { 'class': 'rh-card-title' }, 'DNS & DoH 加密解析'),
				elDnsPill
			]),
			E('div', { 'class': 'rh-row' }, [
				E('label', { 'style': 'display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px;' }, [
					elDnsEnabled, '启用 dnsproxy（dnsmasq 自动转发，永不抢 53 端口）'
				])
			]),
			E('div', { 'class': 'rh-field' }, [
				E('span', { 'class': 'rh-label' }, 'DoH / DoT 上游地址'),
				elDnsUpstream
			]),
			E('div', { 'class': 'rh-field' }, [
				E('span', { 'class': 'rh-label' }, '本地监听端口（默认 5453，禁止 53）'),
				elDnsPort
			]),
			E('div', { 'class': 'rh-btns' }, [
				E('button', {
					'class': 'rh-btn rh-btn-pri',
					'click': function(ev) {
						var btn = ev.target;
						btn.disabled = true;
						callSetDnsproxy(elDnsEnabled.checked ? 1 : 0, Number(elDnsPort.value) || 5453, elDnsUpstream.value.trim())
							.then(function(res) {
								if (res && res.ok === false) {
									ui.addNotification(null, E('p', res.error || '保存失败'), 'warning');
								} else {
									ui.addNotification(null, E('p', 'DNSProxy 配置已保存并生效'), 'info');
								}
								return refreshNow();
							}).finally(function() { btn.disabled = false; });
					}
				}, '保存并生效'),
				E('button', {
					'class': 'rh-btn',
					'click': function(ev) {
						var btn = ev.target;
						btn.disabled = true;
						elDnsResult.textContent = '正在测试解析 baidu.com ...';
						callTestDns().then(function(res) {
							if (res && res.ok) {
								elDnsResult.textContent = '解析成功（' + res.ms + ' ms）：' + res.ips;
							} else {
								elDnsResult.textContent = (res && res.error) || '解析失败';
							}
						}).finally(function() { btn.disabled = false; });
					}
				}, '测试解析'),
				E('button', {
					'class': 'rh-btn',
					'click': function() {
						callAction('flush_dns').then(function() {
							ui.addNotification(null, E('p', '已清空 DNS 缓存并重载解析服务'), 'info');
						});
					}
				}, '清空 DNS 缓存')
			]),
			elDnsResult
		]);

		var fanCard = E('div', { 'class': 'rh-card' }, [
			E('div', { 'class': 'rh-card-hd' }, [
				E('h3', { 'class': 'rh-card-title' }, '散热与风扇温控'),
				elFanPill
			]),
			E('div', { 'class': 'rh-metrics' }, [
				E('div', { 'class': 'rh-mbox' }, [ E('div', { 'class': 'rh-label' }, 'CPU 温度'), elCpuTemp ]),
				E('div', { 'class': 'rh-mbox' }, [ E('div', { 'class': 'rh-label' }, '2.5G 网口温度'), elEthTemp ]),
				E('div', { 'class': 'rh-mbox' }, [ E('div', { 'class': 'rh-label' }, '风扇转速'), elFanRpm ]),
				E('div', { 'class': 'rh-mbox' }, [ E('div', { 'class': 'rh-label' }, 'PWM 占空比'), elFanPwm ])
			]),
			E('div', { 'class': 'rh-btns' }, [
				makeFanBtn('auto', '自动停转 (70℃起转)'),
				makeFanBtn('auto_curve', '线性温控'),
				makeFanBtn('quiet', '静音微风 (25%)'),
				makeFanBtn('cool', '强力散热 (80%)')
			])
		]);

		var memPwCard = E('div', { 'class': 'rh-card' }, [
			E('div', { 'class': 'rh-card-hd' }, [
				E('h3', { 'class': 'rh-card-title' }, '内存健康 & PassWall2'),
				elPw2Pill
			]),
			E('div', {}, [
				elMemText,
				E('div', { 'class': 'rh-bar-bg' }, [ elMemBar ])
			]),
			E('div', {}, [
				elSwapText,
				E('div', { 'class': 'rh-bar-bg' }, [ elSwapBar ])
			]),
			E('div', { 'class': 'rh-btns' }, [
				elPw2Btn,
				E('button', {
					'class': 'rh-btn',
					'click': function() {
						callAction('drop_caches').then(function() {
							ui.addNotification(null, E('p', '已释放系统页缓存'), 'info');
							return refreshNow();
						});
					}
				}, '一键释放内存缓存')
			]),
			elPw2Note
		]);

		var netCard = E('div', { 'class': 'rh-card' }, [
			E('div', { 'class': 'rh-card-hd' }, [
				E('h3', { 'class': 'rh-card-title' }, '常用网络与直达入口'),
				elPfPill
			]),
			E('div', { 'class': 'rh-row' }, [
				E('div', {}, [
					E('div', { 'style': 'font-size:13px;font-weight:600;' }, '端口转发 GL-16873'),
					E('div', { 'class': 'rh-note' }, 'WAN 16873 (TCP/UDP) → 192.168.8.120:16873')
				]),
				elPfBtn
			]),
			E('div', { 'class': 'rh-btns' }, [
				E('button', {
					'class': 'rh-btn',
					'click': function() {
						callAction('reload_firewall').then(function() {
							ui.addNotification(null, E('p', '防火墙已重载'), 'info');
						});
					}
				}, '重载防火墙')
			]),
			E('div', { 'class': 'rh-label' }, '常用高级页面直达'),
			E('div', { 'class': 'rh-links' }, [
				E('a', { 'class': 'rh-link', 'href': L.url('admin/dashboard') }, 'Vantage 仪表盘'),
				E('a', { 'class': 'rh-link', 'href': L.url('admin/services/passwall2') }, 'PassWall2 详情'),
				E('a', { 'class': 'rh-link', 'href': L.url('admin/network/dhcp') }, '原生 DHCP/DNS'),
				E('a', { 'class': 'rh-link', 'href': L.url('admin/network/firewall') }, '防火墙规则'),
				E('a', { 'class': 'rh-link', 'href': L.url('admin/system/startup') }, '开机启动项')
			])
		]);

		updateUI(st);
		poll.add(refreshNow, 5);

		return E('div', { 'class': 'rh-wrap' }, [
			style,
			E('div', { 'class': 'rh-head' }, [
				E('div', {}, [
					E('h2', { 'class': 'rh-title' }, '快捷控制台'),
					elUptime
				]),
				E('button', { 'class': 'rh-btn', 'click': refreshNow }, '立即刷新')
			]),
			E('div', { 'class': 'rh-grid' }, [ dnsCard, fanCard, memPwCard, netCard ])
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
