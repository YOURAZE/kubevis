const content = document.getElementById('content');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalClose = document.getElementById('modal-close');
let modalCleanup = null;

const state = {
  view: 'dashboard',
  namespace: 'default',
  role: 'readonly',
  search: {
    pods: '',
    services: '',
    pvcs: '',
    configmaps: '',
    secrets: ''
  },
  helmLocal: {
    name: '',
    version: '',
    filePath: ''
  }
};

const API_BASE = '/api';

function setActiveNav(view) {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
}

function openModal(title, body, asHtml = false, onClose = null) {
  modalTitle.textContent = title;
  if (asHtml) {
    modalBody.innerHTML = body || '';
    modalBody.style.whiteSpace = 'normal';
  } else {
    modalBody.textContent = body || '';
    modalBody.style.whiteSpace = 'pre-wrap';
  }
  modalCleanup = onClose;
  modal.classList.remove('hidden');
}

function closeModal() {
  modal.classList.add('hidden');
  if (modalCleanup) {
    modalCleanup();
    modalCleanup = null;
  }
}

modalClose.addEventListener('click', closeModal);

function toggleTheme() {
  document.body.classList.toggle('dark');
}

document.getElementById('toggle-theme').addEventListener('change', toggleTheme);

function request(path, options = {}) {
  const headers = Object.assign({
    'Content-Type': 'application/json',
    'X-User': 'demo',
    'X-Role': state.role
  }, options.headers || {});
  if (options.body instanceof FormData) {
    delete headers['Content-Type'];
  }
  return fetch(`${API_BASE}${path}`, { ...options, headers });
}

async function fetchJSON(path) {
  const res = await request(path);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

async function requestJSON(path, options = {}) {
  const res = await request(path, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

function renderSection(title, bodyHTML) {
  content.innerHTML = `<h2>${title}</h2>${bodyHTML}`;
}

function renderTable(headers, rows) {
  const head = headers.map(h => `<th>${h}</th>`).join('');
  const body = rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('');
  return `<table class="table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function renderBar(used, total) {
  const safeTotal = total > 0 ? total : 1;
  const percent = Math.min(100, Math.max(0, Math.round((used / safeTotal) * 100)));
  return `
    <div>${used} / ${total}</div>
    <div class="progress"><span style="width:${percent}%"></span></div>
  `;
}

function parseKeyValue(input) {
  const out = {};
  if (!input) return out;
  input.split(',').map(s => s.trim()).filter(Boolean).forEach(pair => {
    const [key, value] = pair.split('=');
    if (key) out[key.trim()] = (value || '').trim();
  });
  return out;
}

function parseTaintsInput(input) {
  if (!input) return [];
  return input.split(',').map(s => s.trim()).filter(Boolean);
}

function parseListInput(input) {
  if (!input) return [];
  return input.split(',').map(s => s.trim()).filter(Boolean);
}

function parsePortsInput(input) {
  if (!input) return [];
  return input.split(',').map(raw => raw.trim()).filter(Boolean).map(segment => {
    const [portPart, protoPart] = segment.split('/');
    const [portStr, targetStr] = portPart.split(':');
    const port = parseInt(portStr, 10);
    if (!port) return null;
    const target = targetStr ? parseInt(targetStr, 10) : 0;
    const protocol = protoPart ? protoPart.toUpperCase() : 'TCP';
    return { port, target_port: target, protocol };
  }).filter(Boolean);
}

function parsePVCMounts(input) {
  if (!input) return [];
  return input.split(',').map(raw => raw.trim()).filter(Boolean).map(pair => {
    const [claim, mount] = pair.split(':');
    if (!claim || !mount) return null;
    return { claim_name: claim.trim(), mount_path: mount.trim() };
  }).filter(Boolean);
}

function parseJSONMap(input) {
  if (!input) return {};
  const parsed = JSON.parse(input);
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const out = {};
    Object.entries(parsed).forEach(([key, value]) => {
      out[key] = value === null || value === undefined ? '' : String(value);
    });
    return out;
  }
  throw new Error('JSON 必须是对象格式');
}

function buildDatalist(id, items) {
  const options = (items || []).map(item => `<option value="${item}"></option>`).join('');
  return `<datalist id="${id}">${options}</datalist>`;
}

function apiWebsocketURL(path) {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${location.host}${API_BASE}${path}`;
}

function podStatusBadge(pod) {
  const phase = (pod.phase || '').toLowerCase();
  const reason = (pod.reason || '').toLowerCase();
  if (reason.includes('crashloopbackoff') || reason.includes('imagepullbackoff') || reason.includes('errimagepull') || phase === 'failed') {
    return badge('Error', pod.reason || 'Error');
  }
  if (phase === 'pending' || reason.includes('containercreating') || reason.includes('podinitializing') || reason.includes('terminating') || phase === 'unknown') {
    return badge('Pending', pod.reason || 'Pending');
  }
  if (phase === 'running') {
    return badge('Running');
  }
  if (phase === 'succeeded' || reason.includes('completed') || reason.includes('stopped') || reason.includes('terminated')) {
    return badge('Stopped', pod.reason || 'Stopped');
  }
  return badge(pod.phase || 'Unknown', pod.reason || '');
}

function badge(status, detail = '') {
  const normalized = (status || '').toLowerCase();
  const cls = normalized === 'ready' || normalized === 'running' || normalized === 'bound' ? 'success'
    : normalized === 'pending' || normalized === 'progressing' || normalized === 'terminating' || normalized === 'idle' || normalized === 'stopped' ? 'warning'
    : normalized === 'error' || normalized === 'failed' ? 'error'
    : normalized === 'notready' || normalized === 'unknown' || normalized === 'offline' ? 'offline'
    : '';
  const label = detail ? `${status} (${detail})` : status;
  return `<span class="badge ${cls}">${label}</span>`;
}

function renderInfoList(pairs) {
  return pairs.map(([key, value]) => `
    <div class="form-row">
      <strong>${key}</strong>
      <div>${value || '-'}</div>
    </div>
  `).join('');
}

function openLogStream(ns, name, container) {
  let source = null;
  const qs = container ? `&container=${encodeURIComponent(container)}` : '';
  openModal(`日志 ${ns}/${name}`, `<div class="log-stream" id="log-stream"></div>`, true, () => {
    if (source) source.close();
  });
  const target = document.getElementById('log-stream');
  source = new EventSource(`${API_BASE}/pods/${ns}/${name}/logs?follow=1&tail=200${qs}`);
  source.onmessage = (evt) => {
    target.textContent += `${evt.data}\n`;
    target.scrollTop = target.scrollHeight;
  };
  source.onerror = () => {
    target.textContent += '\n[日志流已断开]\n';
  };
}

function computeTerminalSize(el) {
  const width = el.clientWidth || 640;
  const height = el.clientHeight || 320;
  const cols = Math.max(40, Math.floor(width / 8));
  const rows = Math.max(12, Math.floor(height / 18));
  return { rows, cols };
}

function openTerminal(ns, name, container) {
  let socket = null;
  let history = [];
  let historyIndex = 0;
  const qs = container ? `?container=${encodeURIComponent(container)}` : '';
  openModal(`终端 ${ns}/${name}`, `
    <div class="terminal-output" id="terminal-output"></div>
    <div class="terminal-bar">
      <input id="terminal-capture" type="text" placeholder="点击这里输入（实时）" autocomplete="off" />
      <button class="button" id="terminal-ctrlc">Ctrl+C</button>
      <button class="button" id="terminal-clear">清屏</button>
    </div>
    <div class="terminal-bar">
      <input id="terminal-command" type="text" placeholder="快速命令（回车发送）" autocomplete="off" />
      <button class="button" id="terminal-send">发送</button>
    </div>
  `, true, () => {
    window.removeEventListener('resize', handleResize);
    if (socket) socket.close();
  });
  const output = document.getElementById('terminal-output');
  const capture = document.getElementById('terminal-capture');
  const commandInput = document.getElementById('terminal-command');
  const sendBtn = document.getElementById('terminal-send');
  const ctrlBtn = document.getElementById('terminal-ctrlc');
  const clearBtn = document.getElementById('terminal-clear');
  socket = new WebSocket(apiWebsocketURL(`/pods/${ns}/${name}/exec${qs}`));
  const handleResize = () => {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    const size = computeTerminalSize(output);
    socket.send(JSON.stringify({ type: 'resize', rows: size.rows, cols: size.cols }));
  };
  socket.onopen = () => {
    handleResize();
    capture.focus();
  };
  socket.onmessage = (evt) => {
    try {
      const msg = JSON.parse(evt.data);
      if (msg.type === 'stdout' || msg.type === 'stderr') {
        output.textContent += msg.data;
        if (output.textContent.length > 50000) {
          output.textContent = output.textContent.slice(-20000);
        }
      } else if (msg.type === 'error') {
        output.textContent += `\n[错误] ${msg.data}\n`;
      }
    } catch (err) {
      output.textContent += evt.data;
    }
    output.scrollTop = output.scrollHeight;
  };
  socket.onerror = () => {
    output.textContent += '\n[终端连接异常]\n';
  };
  const sendRaw = (value) => {
    if (!value || !socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: 'stdin', data: value }));
  };
  const sendCommand = () => {
    const value = commandInput.value;
    if (!value || !socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: 'stdin', data: `${value}\n` }));
    history.push(value);
    historyIndex = history.length;
    commandInput.value = '';
  };
  const sendKey = (e) => {
    if (e.isComposing) return;
    const key = e.key;
    if (e.ctrlKey && key.length === 1) {
      const code = key.toUpperCase().charCodeAt(0) & 31;
      sendRaw(String.fromCharCode(code));
      e.preventDefault();
      return;
    }
    if (e.metaKey || e.altKey) return;
    if (key.length === 1) {
      sendRaw(key);
      e.preventDefault();
      return;
    }
    switch (key) {
      case 'Enter':
        sendRaw('\n');
        e.preventDefault();
        break;
      case 'Backspace':
        sendRaw('\x7f');
        e.preventDefault();
        break;
      case 'Tab':
        sendRaw('\t');
        e.preventDefault();
        break;
      case 'Escape':
        sendRaw('\x1b');
        e.preventDefault();
        break;
      case 'ArrowUp':
        sendRaw('\x1b[A');
        e.preventDefault();
        break;
      case 'ArrowDown':
        sendRaw('\x1b[B');
        e.preventDefault();
        break;
      case 'ArrowRight':
        sendRaw('\x1b[C');
        e.preventDefault();
        break;
      case 'ArrowLeft':
        sendRaw('\x1b[D');
        e.preventDefault();
        break;
      case 'Delete':
        sendRaw('\x1b[3~');
        e.preventDefault();
        break;
      case 'Home':
        sendRaw('\x1b[H');
        e.preventDefault();
        break;
      case 'End':
        sendRaw('\x1b[F');
        e.preventDefault();
        break;
      case 'PageUp':
        sendRaw('\x1b[5~');
        e.preventDefault();
        break;
      case 'PageDown':
        sendRaw('\x1b[6~');
        e.preventDefault();
        break;
      default:
        break;
    }
  };
  capture.addEventListener('keydown', sendKey);
  capture.addEventListener('compositionend', (e) => {
    if (e.data) {
      sendRaw(e.data);
    }
    capture.value = '';
  });
  capture.addEventListener('paste', (e) => {
    const text = e.clipboardData ? e.clipboardData.getData('text') : '';
    if (text) sendRaw(text);
    e.preventDefault();
  });
  capture.addEventListener('input', () => {
    capture.value = '';
  });

  commandInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') {
      if (historyIndex > 0) {
        historyIndex -= 1;
        commandInput.value = history[historyIndex] || '';
      }
      e.preventDefault();
      return;
    }
    if (e.key === 'ArrowDown') {
      if (historyIndex < history.length - 1) {
        historyIndex += 1;
        commandInput.value = history[historyIndex] || '';
      } else {
        historyIndex = history.length;
        commandInput.value = '';
      }
      e.preventDefault();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      sendCommand();
    }
  });
  sendBtn.addEventListener('click', sendCommand);
  ctrlBtn.addEventListener('click', () => {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: 'stdin', data: '\u0003' }));
  });
  clearBtn.addEventListener('click', () => {
    output.textContent = '';
  });
  window.addEventListener('resize', handleResize);
}

async function renderDashboard() {
  try {
    const data = await fetchJSON('/dashboard');
    const cards = `
      <div class="card-grid">
        <div class="card"><h4>Nodes</h4><div class="stat">${data.counts.nodes}</div></div>
        <div class="card"><h4>Pods</h4><div class="stat">${data.counts.pods}</div></div>
        <div class="card"><h4>Deployments</h4><div class="stat">${data.counts.deployments}</div></div>
        <div class="card"><h4>Services</h4><div class="stat">${data.counts.services}</div></div>
      </div>
    `;
    const usage = `
      <div class="card-grid" style="margin-top:16px;">
        <div class="card"><h4>CPU 使用 (m)</h4><div class="stat">${data.usage.cpu_usage_milli} / ${data.usage.cpu_capacity_milli}</div></div>
        <div class="card"><h4>内存使用 (Mi)</h4><div class="stat">${data.usage.mem_usage_mi} / ${data.usage.mem_capacity_mi}</div></div>
      </div>
    `;
    const warnings = data.warnings || [];
    const warningRows = warnings.map(w => [w.namespace, w.reason, w.message, w.last_seen]);
    const warningTable = renderTable(['命名空间', '原因', '消息', '时间'], warningRows);
    const abnormal = data.abnormal_pods || [];
    const abnormalRows = abnormal.map(p => [p.namespace, p.name, badge(p.phase), p.reason || '-']);
    const abnormalTable = renderTable(['命名空间', 'Pod', '状态', '原因'], abnormalRows);

    renderSection('仪表盘', `${cards}${usage}<div class="card" style="margin-top:16px;"><h4>24h 警告事件</h4>${warningTable}</div><div class="card" style="margin-top:16px;"><h4>异常 Pod</h4>${abnormalTable}</div>`);
  } catch (err) {
    renderSection('仪表盘', `<div class="card">加载失败: ${err.message}</div>`);
  }
}

function openClusterForm() {
  openModal('添加集群', `
    <form id="cluster-form">
      <div class="form-grid">
        <div class="form-row">
          <label>集群名称</label>
          <input id="cluster-name" type="text" placeholder="prod-cluster" required />
        </div>
        <div class="form-row">
          <label>kubeconfig 路径</label>
          <input id="cluster-kubeconfig" type="text" placeholder="/var/run/kubeconfig" />
        </div>
        <div class="form-row">
          <label>Context</label>
          <input id="cluster-context" type="text" placeholder="context-name" />
        </div>
        <div class="form-row">
          <label>备注</label>
          <input id="cluster-desc" type="text" placeholder="生产集群" />
        </div>
      </div>
      <div class="form-actions">
        <button class="button primary" type="submit">保存</button>
      </div>
    </form>
  `, true);

  const form = document.getElementById('cluster-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: document.getElementById('cluster-name').value.trim(),
        kubeconfig: document.getElementById('cluster-kubeconfig').value.trim(),
        context: document.getElementById('cluster-context').value.trim(),
        description: document.getElementById('cluster-desc').value.trim()
      };
      if (!payload.name) {
        openModal('保存失败', '集群名称必填');
        return;
      }
      await requestJSON('/clusters', { method: 'POST', body: JSON.stringify(payload) });
      openModal('保存完成', payload.name);
      renderClusters();
    } catch (err) {
      openModal('保存失败', err.message);
    }
  });
}

async function renderClusters() {
  try {
    const data = await fetchJSON('/clusters');
    const items = data.items || [];
    const current = data.current || 'default';
    const options = Array.from(new Set(['default', ...items.map(c => c.name)]));
    const rows = items.map(c => [
      c.name,
      c.name === current ? badge('Running') : '-',
      c.kubeconfig || '-',
      c.context || '-',
      c.description || '-',
      c.added_at || '-',
      `<button class="button" data-action="cluster-delete" data-name="${c.name}">删除</button>`
    ]);
    const toolbar = `
      <div class="toolbar">
        <select id="cluster-current">
          ${options.map(name => `<option value="${name}" ${name === current ? 'selected' : ''}>${name}</option>`).join('')}
        </select>
        <button class="button" id="cluster-switch">切换集群</button>
        <button class="button" id="cluster-refresh">刷新</button>
        <button class="button primary" id="cluster-add">添加集群</button>
      </div>
    `;
    const table = renderTable(['名称', '当前', 'kubeconfig', 'Context', '备注', '添加时间', '操作'], rows);
    const currentInfo = `<div class="card" style="margin-bottom:12px;">当前集群: <strong>${current}</strong></div>`;
    renderSection('集群管理', `${currentInfo}${toolbar}<div class="card">${table}</div>`);

    document.getElementById('cluster-refresh').addEventListener('click', renderClusters);
    document.getElementById('cluster-add').addEventListener('click', openClusterForm);
    document.getElementById('cluster-switch').addEventListener('click', async () => {
      const selected = document.getElementById('cluster-current').value;
      if (!selected) return;
      try {
        await requestJSON('/clusters/current', { method: 'POST', body: JSON.stringify({ name: selected }) });
        openModal('切换完成', selected);
        renderClusters();
      } catch (err) {
        openModal('切换失败', err.message);
      }
    });
    content.querySelectorAll('button[data-action="cluster-delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const name = btn.dataset.name;
        if (!confirm(`确认删除集群 ${name} ?`)) return;
        try {
          await requestJSON(`/clusters/${encodeURIComponent(name)}`, { method: 'DELETE' });
          openModal('删除完成', name);
          renderClusters();
        } catch (err) {
          openModal('删除失败', err.message);
        }
      });
    });
  } catch (err) {
    renderSection('集群管理', `<div class="card">加载失败: ${err.message}</div>`);
  }
}

async function renderNodes() {
  try {
    const data = await fetchJSON('/nodes');
    const rows = data.items.map(n => [
      `<button class="button" data-action="detail" data-node="${n.name}">${n.name}</button>`,
      badge(n.status),
      n.roles,
      n.ip,
      n.version,
      n.proxy_version || '-',
      n.runtime,
      n.os_image,
      n.kernel,
      n.age,
      n.schedulable ? '可调度' : '不可调度',
      `<button class="button" data-action="cordon" data-node="${n.name}">Cordon</button>
       <button class="button" data-action="uncordon" data-node="${n.name}">Uncordon</button>
       <button class="button" data-action="drain" data-node="${n.name}">Drain</button>
       <button class="button" data-action="labels" data-node="${n.name}">标签</button>
       <button class="button" data-action="taints" data-node="${n.name}">污点</button>
       <button class="button" data-action="delete" data-node="${n.name}">删除</button>`
    ]);
    const table = renderTable(['名称', '状态', '角色', 'IP', 'Kubelet', 'KubeProxy', '运行时', 'OS', '内核', '运行时长', '调度', '操作'], rows);
    const toolbar = `
      <div class="toolbar">
        <button class="button primary" id="node-add">新增节点</button>
      </div>
    `;
    renderSection('节点管理', `${toolbar}<div class="card">${table}</div>`);

    document.getElementById('node-add').addEventListener('click', async () => {
      const name = prompt('节点名称');
      if (!name) return;
      const labelsInput = prompt('标签 (key=value,key2=value2)');
      const taintsInput = prompt('污点 (key=value:NoSchedule,...)');
      const schedulable = confirm('是否允许调度 Pod? 点击确认=可调度');
      try {
        await requestJSON('/nodes', {
          method: 'POST',
          body: JSON.stringify({
            name,
            labels: parseKeyValue(labelsInput),
            taints: parseTaintsInput(taintsInput),
            schedulable
          })
        });
        openModal('新增节点', name);
        renderNodes();
      } catch (err) {
        openModal('新增失败', err.message);
      }
    });

    content.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const action = btn.dataset.action;
        const node = btn.dataset.node;
        if (action === 'detail') {
          await showNodeDetail(node);
          return;
        }
        if (action === 'labels') {
          const input = prompt('设置标签 (key=value,key2=value2)');
          if (input == null) return;
          try {
            await requestJSON(`/nodes/${node}/labels`, {
              method: 'PATCH',
              body: JSON.stringify({ labels: parseKeyValue(input) })
            });
            openModal('标签已更新', node);
            renderNodes();
          } catch (err) {
            openModal('更新失败', err.message);
          }
          return;
        }
        if (action === 'taints') {
          const input = prompt('设置污点 (key=value:NoSchedule,...)');
          if (input == null) return;
          try {
            await requestJSON(`/nodes/${node}/taints`, {
              method: 'PATCH',
              body: JSON.stringify({ taints: parseTaintsInput(input) })
            });
            openModal('污点已更新', node);
            renderNodes();
          } catch (err) {
            openModal('更新失败', err.message);
          }
          return;
        }
        if (action === 'delete') {
          if (!confirm(`确认删除节点 ${node} ?`)) return;
          try {
            await requestJSON(`/nodes/${node}`, { method: 'DELETE' });
            openModal('删除完成', node);
            renderNodes();
          } catch (err) {
            openModal('删除失败', err.message);
          }
          return;
        }
        if (!confirm(`确认执行 ${action} ${node} ?`)) return;
        try {
          await requestJSON(`/nodes/${node}/${action}`, { method: 'POST' });
          openModal('操作成功', `${action} ${node}`);
        } catch (err) {
          openModal('操作失败', err.message || '请求失败');
        }
      });
    });
  } catch (err) {
    renderSection('节点管理', `<div class="card">加载失败: ${err.message}</div>`);
  }
}

async function showNodeDetail(node) {
  try {
    const data = await fetchJSON(`/nodes/${node}`);
    const labels = Object.entries(data.labels || {}).map(([k, v]) => `${k}=${v}`).join(', ') || '-';
    const taints = (data.taints || []).join(', ') || '-';
    const usage = data.usage || {};
    const alloc = data.allocatable || {};
    const cap = data.capacity || {};
    const cpu = renderBar(usage.cpu_usage_milli || 0, alloc.cpu_capacity_milli || cap.cpu_capacity_milli || 0);
    const mem = renderBar(usage.mem_usage_mi || 0, alloc.mem_capacity_mi || cap.mem_capacity_mi || 0);
    const storage = renderBar(usage.storage_usage_mi || 0, alloc.storage_capacity_mi || cap.storage_capacity_mi || 0);
    const pods = (data.pods || []).map(p => [
      p.namespace,
      p.name,
      podStatusBadge(p),
      p.reason || '-'
    ]);
    const podsTable = renderTable(['命名空间', 'Pod', '状态', '原因'], pods);

    const detail = `
      <div class="card">
        <h4>基础信息</h4>
        <div>状态：${badge(data.status || 'Unknown')}</div>
        <div>调度：${data.schedulable ? '可调度' : '不可调度'}</div>
        <div>Kubelet：${data.version || '-'}</div>
        <div>KubeProxy：${data.proxy_version || '-'}</div>
        <div>运行时：${data.runtime || '-'}</div>
        <div>OS：${data.os_image || '-'}</div>
        <div>内核：${data.kernel || '-'}</div>
      </div>
      <div class="card" style="margin-top:12px;">
        <h4>资源使用</h4>
        <div>CPU (m): ${cpu}</div>
        <div>内存 (Mi): ${mem}</div>
        <div>磁盘 (Mi): ${storage}</div>
      </div>
      <div class="card" style="margin-top:12px;">
        <h4>标签</h4>
        <div>${labels}</div>
      </div>
      <div class="card" style="margin-top:12px;">
        <h4>污点</h4>
        <div>${taints}</div>
      </div>
      <div class="card" style="margin-top:12px;">
        <h4>Pod 列表</h4>
        ${podsTable}
      </div>
    `;
    openModal(`节点详情 ${node}`, detail, true);
  } catch (err) {
    openModal('节点详情加载失败', err.message);
  }
}

async function renderWorkloads() {
  try {
    const data = await fetchJSON(`/workloads/deployments?namespace=${state.namespace}`);
    const rows = data.items.map(d => [
      d.namespace,
      d.name,
      `${d.ready}/${d.replicas}`,
      d.images.join(', '),
      d.age,
      `<button class="button" data-action="scale" data-name="${d.name}" data-ns="${d.namespace}">扩缩容</button>
       <button class="button" data-action="image" data-name="${d.name}" data-ns="${d.namespace}">更新镜像</button>`
    ]);
    const toolbar = `
      <div class="toolbar">
        <input id="ns-input" value="${state.namespace}" placeholder="namespace" />
        <button class="button" id="ns-apply">切换命名空间</button>
        <button class="button primary" id="create-deploy">新建 Deployment</button>
      </div>
    `;
    const table = renderTable(['命名空间', '名称', '副本', '镜像', '运行时长', '操作'], rows);
    renderSection('工作负载', `${toolbar}<div class="card">${table}</div>`);

    document.getElementById('ns-apply').addEventListener('click', () => {
      state.namespace = document.getElementById('ns-input').value || 'default';
      renderWorkloads();
    });

    document.getElementById('create-deploy').addEventListener('click', async () => {
      const name = prompt('应用名称');
      const image = prompt('镜像地址');
      const port = prompt('容器端口 (可选)');
      if (!name || !image) return;
      const payload = {
        namespace: state.namespace,
        name,
        image,
        port: port ? parseInt(port, 10) : undefined
      };
      try {
        const res = await request('/workloads/deployments?preview=true', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        const previewData = await res.json();
        openModal('YAML 预览', previewData.yaml || '');
        if (confirm('确认部署?')) {
          await request('/workloads/deployments', { method: 'POST', body: JSON.stringify(payload) });
          openModal('部署成功', name);
          renderWorkloads();
        }
      } catch (err) {
        openModal('创建失败', err.message);
      }
    });

    content.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const action = btn.dataset.action;
        const name = btn.dataset.name;
        const ns = btn.dataset.ns;
        if (action === 'scale') {
          const replicas = prompt('副本数', '1');
          if (!replicas) return;
          await request(`/workloads/deployments/${ns}/${name}/scale`, {
            method: 'POST',
            body: JSON.stringify({ replicas: parseInt(replicas, 10) })
          });
          openModal('扩缩容完成', `${name} -> ${replicas}`);
        }
        if (action === 'image') {
          const image = prompt('新的镜像地址');
          if (!image) return;
          await request(`/workloads/deployments/${ns}/${name}/image`, {
            method: 'POST',
            body: JSON.stringify({ image })
          });
          openModal('镜像更新完成', image);
        }
      });
    });
  } catch (err) {
    renderSection('工作负载', `<div class="card">加载失败: ${err.message}</div>`);
  }
}

async function openPodDetail(ns, name) {
  try {
    const data = await fetchJSON(`/pods/${ns}/${name}`);
    const body = renderInfoList([
      ['名称', `${data.namespace}/${data.name}`],
      ['状态', badge(data.phase, data.reason)],
      ['Pod IP', data.ip],
      ['Service 地址', (data.services || []).join(', ') || '-'],
      ['镜像', (data.images || []).join(', ') || '-'],
      ['副本', `${data.ready}/${data.total}`],
      ['CPU 使用', `${data.cpu_usage_milli} m`],
      ['内存使用', `${data.mem_usage_mi} Mi`],
      ['磁盘使用', `${data.storage_usage_mi} Mi`],
      ['节点', data.node]
    ]);
    openModal(`Pod 详情 ${ns}/${name}`, body, true);
  } catch (err) {
    openModal('Pod 详情获取失败', err.message);
  }
}

function openWorkloadCreateModal() {
  openModal('创建 Pod/工作负载', `
    <form id="pod-create-form">
      <div class="form-grid">
        <div class="form-row">
          <label>控制器</label>
          <select id="pod-type">
            <option value="deployment">Deployment</option>
            <option value="statefulset">StatefulSet</option>
            <option value="cronjob">CronJob</option>
          </select>
        </div>
        <div class="form-row">
          <label>名称</label>
          <input id="pod-name" type="text" placeholder="app-name" required />
        </div>
        <div class="form-row">
          <label>命名空间</label>
          <input id="pod-ns" type="text" value="${state.namespace}" />
        </div>
        <div class="form-row">
          <label>镜像</label>
          <input id="pod-image" type="text" placeholder="nginx:latest" required />
        </div>
        <div class="form-row">
          <label>副本数</label>
          <input id="pod-replicas" type="number" min="1" placeholder="1" />
        </div>
        <div class="form-row">
          <label>Cron 调度</label>
          <input id="pod-schedule" type="text" placeholder="*/5 * * * *" />
        </div>
        <div class="form-row">
          <label>容器端口</label>
          <input id="pod-port" type="number" min="1" placeholder="80" />
        </div>
        <div class="form-row">
          <label>Service 类型</label>
          <select id="pod-service-type">
            <option value="">不创建 Service</option>
            <option value="clusterip">ClusterIP</option>
            <option value="nodeport">NodePort</option>
            <option value="loadbalancer">LoadBalancer</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <label>环境变量 (key=value, key2=value2)</label>
        <input id="pod-env" type="text" placeholder="ENV=prod,DEBUG=false" />
      </div>
      <div class="form-row">
        <label>Requests (cpu=100m,memory=128Mi)</label>
        <input id="pod-req" type="text" placeholder="cpu=100m,memory=128Mi" />
      </div>
      <div class="form-row">
        <label>Limits (cpu=200m,memory=256Mi)</label>
        <input id="pod-limit" type="text" placeholder="cpu=200m,memory=256Mi" />
      </div>
      <div class="form-row">
        <label>挂载 PVC (claim:/path,claim2:/data)</label>
        <input id="pod-pvcs" type="text" placeholder="data:/data,logs:/var/log" />
      </div>
      <div class="form-row">
        <label>ConfigMap 关联 (name1,name2)</label>
        <input id="pod-configmaps" type="text" placeholder="cm-a,cm-b" />
      </div>
      <div class="form-row">
        <label>Secret 关联 (name1,name2)</label>
        <input id="pod-secrets" type="text" placeholder="secret-a,secret-b" />
      </div>
      <div class="form-actions">
        <button class="button primary" type="submit">创建</button>
      </div>
    </form>
  `, true);

  const form = document.getElementById('pod-create-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const payload = {
        type: document.getElementById('pod-type').value,
        namespace: document.getElementById('pod-ns').value || state.namespace,
        name: document.getElementById('pod-name').value.trim(),
        image: document.getElementById('pod-image').value.trim(),
        schedule: document.getElementById('pod-schedule').value.trim(),
        service_type: document.getElementById('pod-service-type').value,
        env: parseKeyValue(document.getElementById('pod-env').value),
        requests: parseKeyValue(document.getElementById('pod-req').value),
        limits: parseKeyValue(document.getElementById('pod-limit').value),
        configmaps: parseListInput(document.getElementById('pod-configmaps').value),
        secrets: parseListInput(document.getElementById('pod-secrets').value),
        pvcs: parsePVCMounts(document.getElementById('pod-pvcs').value)
      };
      const replicas = parseInt(document.getElementById('pod-replicas').value, 10);
      const port = parseInt(document.getElementById('pod-port').value, 10);
      if (replicas) payload.replicas = replicas;
      if (port) payload.port = port;
      if (!payload.name || !payload.image) {
        openModal('创建失败', '名称和镜像为必填项');
        return;
      }
      await requestJSON('/workloads/create', { method: 'POST', body: JSON.stringify(payload) });
      openModal('创建成功', `${payload.namespace}/${payload.name}`);
      renderPods();
    } catch (err) {
      openModal('创建失败', err.message);
    }
  });
}

async function renderPods() {
  try {
    const query = state.search.pods || '';
    const ns = state.namespace || 'default';
    const listNamespace = query ? 'all' : ns;
    const [data, allPods] = await Promise.all([
      fetchJSON(`/pods?namespace=${encodeURIComponent(listNamespace)}&q=${encodeURIComponent(query)}`),
      fetchJSON('/pods?namespace=all')
    ]);
    const suggestions = (allPods.items || []).map(p => p.name);
    const toolbar = `
      <div class="toolbar">
        <input id="pods-ns" value="${ns}" placeholder="namespace 或 all" />
        <input id="pods-query" list="pod-suggestions" placeholder="搜索 Pod (全局)" value="${query}" />
        <button class="button" id="pods-search">搜索</button>
        <button class="button" id="pods-refresh">刷新</button>
        <button class="button primary" id="pods-create">创建 Pod</button>
        ${buildDatalist('pod-suggestions', suggestions)}
      </div>
    `;
    const rows = (data.items || []).map(p => [
      p.namespace,
      p.name,
      podStatusBadge(p),
      `${p.ready}/${p.total}`,
      p.node || '-',
      p.restarts,
      p.age,
      `<button class="button" data-action="pod-detail" data-name="${p.name}" data-ns="${p.namespace}">详情</button>
       <button class="button" data-action="pod-logs" data-name="${p.name}" data-ns="${p.namespace}">日志</button>
       <button class="button" data-action="pod-exec" data-name="${p.name}" data-ns="${p.namespace}">终端</button>
       <button class="button" data-action="pod-restart" data-name="${p.name}" data-ns="${p.namespace}">重启</button>`
    ]);
    const table = renderTable(['命名空间', '名称', '状态', '副本', '节点', '重启次数', '运行时长', '操作'], rows);
    renderSection('Pods', `${toolbar}<div class="card">${table}</div>`);

    document.getElementById('pods-search').addEventListener('click', () => {
      state.namespace = document.getElementById('pods-ns').value || 'default';
      state.search.pods = document.getElementById('pods-query').value.trim();
      renderPods();
    });
    document.getElementById('pods-refresh').addEventListener('click', renderPods);
    document.getElementById('pods-create').addEventListener('click', openWorkloadCreateModal);

    content.querySelectorAll('button[data-action="pod-detail"]').forEach(btn => {
      btn.addEventListener('click', () => openPodDetail(btn.dataset.ns, btn.dataset.name));
    });
    content.querySelectorAll('button[data-action="pod-logs"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const container = prompt('容器名 (可选)');
        openLogStream(btn.dataset.ns, btn.dataset.name, container);
      });
    });
    content.querySelectorAll('button[data-action="pod-exec"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const container = prompt('容器名 (可选)');
        openTerminal(btn.dataset.ns, btn.dataset.name, container);
      });
    });
    content.querySelectorAll('button[data-action="pod-restart"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ns = btn.dataset.ns;
        const name = btn.dataset.name;
        if (!confirm(`确认重启 ${ns}/${name} ?`)) return;
        try {
          await requestJSON(`/pods/${ns}/${name}/restart`, { method: 'POST' });
          openModal('重启成功', `${ns}/${name}`);
          renderPods();
        } catch (err) {
          openModal('重启失败', err.message);
        }
      });
    });
  } catch (err) {
    renderSection('Pods', `<div class="card">加载失败: ${err.message}</div>`);
  }
}

async function openServiceDetail(ns, name) {
  try {
    const data = await fetchJSON(`/services/${ns}/${name}`);
    const body = renderInfoList([
      ['名称', `${data.namespace}/${data.name}`],
      ['类型', data.type],
      ['ClusterIP', data.cluster_ip],
      ['端口', data.ports],
      ['关联 Pods', (data.pods || []).join(', ') || '-']
    ]);
    openModal(`Service 详情 ${ns}/${name}`, body, true);
  } catch (err) {
    openModal('Service 详情获取失败', err.message);
  }
}

function openServiceForm(mode, preset = {}) {
  const isEdit = mode === 'edit';
  const title = isEdit ? `编辑 Service ${preset.namespace}/${preset.name}` : '创建 Service';
  const nameAttr = isEdit ? `value="${preset.name}" disabled` : `value="${preset.name || ''}"`;
  const nsAttr = `value="${preset.namespace || state.namespace}"`;
  const portsValue = preset.ports || '';
  const typeValue = (preset.type || '').toLowerCase();
  openModal(title, `
    <form id="service-form">
      <div class="form-grid">
        <div class="form-row">
          <label>名称</label>
          <input id="svc-name" type="text" ${nameAttr} required />
        </div>
        <div class="form-row">
          <label>命名空间</label>
          <input id="svc-ns" type="text" ${nsAttr} ${isEdit ? 'disabled' : ''} />
        </div>
        <div class="form-row">
          <label>类型</label>
          <select id="svc-type">
            <option value="">不修改</option>
            <option value="clusterip" ${typeValue === 'clusterip' ? 'selected' : ''}>ClusterIP</option>
            <option value="nodeport" ${typeValue === 'nodeport' ? 'selected' : ''}>NodePort</option>
            <option value="loadbalancer" ${typeValue === 'loadbalancer' ? 'selected' : ''}>LoadBalancer</option>
            <option value="externalname" ${typeValue === 'externalname' ? 'selected' : ''}>ExternalName</option>
          </select>
        </div>
        <div class="form-row">
          <label>端口 (80:8080/TCP,443/TCP)</label>
          <input id="svc-ports" type="text" value="${portsValue}" />
        </div>
      </div>
      <div class="form-row">
        <label>Selector (key=value, key2=value2)</label>
        <input id="svc-selector" type="text" placeholder="app=demo" />
      </div>
      <div class="form-actions">
        <button class="button primary" type="submit">${isEdit ? '保存' : '创建'}</button>
      </div>
    </form>
  `, true);

  const form = document.getElementById('service-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const ns = document.getElementById('svc-ns').value || state.namespace;
      const name = document.getElementById('svc-name').value.trim();
      const type = document.getElementById('svc-type').value;
      const ports = parsePortsInput(document.getElementById('svc-ports').value);
      const selector = parseKeyValue(document.getElementById('svc-selector').value);

      const payload = {};
      if (!isEdit) {
        payload.namespace = ns;
        payload.name = name;
      }
      if (type) payload.type = type;
      if (ports.length > 0) payload.ports = ports;
      if (Object.keys(selector).length > 0) payload.selector = selector;

      if (!isEdit && (!name || !ns)) {
        openModal('创建失败', '名称和命名空间必填');
        return;
      }

      if (isEdit) {
        await requestJSON(`/services/${preset.namespace}/${preset.name}`, { method: 'PUT', body: JSON.stringify(payload) });
        openModal('更新完成', `${preset.namespace}/${preset.name}`);
      } else {
        await requestJSON('/services', { method: 'POST', body: JSON.stringify(payload) });
        openModal('创建完成', `${ns}/${name}`);
      }
      renderServices();
    } catch (err) {
      openModal('操作失败', err.message);
    }
  });
}

async function renderServices() {
  try {
    const query = state.search.services || '';
    const ns = state.namespace || 'default';
    const listNamespace = query ? 'all' : ns;
    const [services, ingresses, allServices] = await Promise.all([
      fetchJSON(`/services?namespace=${encodeURIComponent(listNamespace)}&q=${encodeURIComponent(query)}`),
      fetchJSON(`/ingresses?namespace=${encodeURIComponent(ns)}`),
      fetchJSON('/services?namespace=all')
    ]);
    const suggestions = (allServices.items || []).map(s => s.name);
    const toolbar = `
      <div class="toolbar">
        <input id="svc-ns-filter" value="${ns}" placeholder="namespace 或 all" />
        <input id="svc-query" list="svc-suggestions" placeholder="搜索 Service (全局)" value="${query}" />
        <button class="button" id="svc-search">搜索</button>
        <button class="button" id="svc-refresh">刷新</button>
        <button class="button primary" id="svc-create">创建 Service</button>
        ${buildDatalist('svc-suggestions', suggestions)}
      </div>
    `;
    const svcRows = (services.items || []).map(s => [
      s.namespace,
      s.name,
      s.type,
      s.cluster_ip,
      s.ports,
      s.age,
      `<button class="button" data-action="svc-detail" data-name="${s.name}" data-ns="${s.namespace}">详情</button>
       <button class="button" data-action="svc-edit" data-name="${s.name}" data-ns="${s.namespace}">修改</button>
       <button class="button" data-action="svc-delete" data-name="${s.name}" data-ns="${s.namespace}">删除</button>`
    ]);
    const ingRows = (ingresses.items || []).map(i => [i.namespace, i.name, i.hosts || '-', i.age]);
    const svcTable = renderTable(['命名空间', '名称', '类型', 'ClusterIP', '端口', '运行时长', '操作'], svcRows);
    const ingTable = renderTable(['命名空间', '名称', 'Hosts', '运行时长'], ingRows);
    renderSection('服务 / Ingress', `${toolbar}<div class="card"><h4>Services</h4>${svcTable}</div><div class="card" style="margin-top:16px;"><h4>Ingresses</h4>${ingTable}</div>`);

    document.getElementById('svc-search').addEventListener('click', () => {
      state.namespace = document.getElementById('svc-ns-filter').value || 'default';
      state.search.services = document.getElementById('svc-query').value.trim();
      renderServices();
    });
    document.getElementById('svc-refresh').addEventListener('click', renderServices);
    document.getElementById('svc-create').addEventListener('click', () => openServiceForm('create'));

    content.querySelectorAll('button[data-action="svc-detail"]').forEach(btn => {
      btn.addEventListener('click', () => openServiceDetail(btn.dataset.ns, btn.dataset.name));
    });
    content.querySelectorAll('button[data-action="svc-edit"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ns = btn.dataset.ns;
        const name = btn.dataset.name;
        try {
          const detail = await fetchJSON(`/services/${ns}/${name}`);
          openServiceForm('edit', { namespace: ns, name, type: detail.type, ports: detail.ports });
        } catch (err) {
          openModal('获取失败', err.message);
        }
      });
    });
    content.querySelectorAll('button[data-action="svc-delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ns = btn.dataset.ns;
        const name = btn.dataset.name;
        if (!confirm(`确认删除 ${ns}/${name} ?`)) return;
        try {
          await requestJSON(`/services/${ns}/${name}`, { method: 'DELETE' });
          openModal('删除完成', `${ns}/${name}`);
          renderServices();
        } catch (err) {
          openModal('删除失败', err.message);
        }
      });
    });
  } catch (err) {
    renderSection('服务 / Ingress', `<div class="card">加载失败: ${err.message}</div>`);
  }
}

async function openConfigMapDetail(ns, name) {
  try {
    const data = await fetchJSON(`/configmaps/${ns}/${name}`);
    const payload = JSON.stringify(data.data || {}, null, 2);
    openModal(`ConfigMap 详情 ${ns}/${name}`, `<pre>${payload}</pre>`, true);
  } catch (err) {
    openModal('ConfigMap 详情获取失败', err.message);
  }
}

function openConfigMapForm(mode, preset = {}) {
  const isEdit = mode === 'edit';
  const title = isEdit ? `编辑 ConfigMap ${preset.namespace}/${preset.name}` : '创建 ConfigMap';
  const nameAttr = isEdit ? `value="${preset.name}" disabled` : `value="${preset.name || ''}"`;
  const nsAttr = `value="${preset.namespace || state.namespace}"`;
  const dataValue = preset.data ? JSON.stringify(preset.data, null, 2) : '';
  openModal(title, `
    <form id="cm-form">
      <div class="form-grid">
        <div class="form-row">
          <label>名称</label>
          <input id="cm-name" type="text" ${nameAttr} required />
        </div>
        <div class="form-row">
          <label>命名空间</label>
          <input id="cm-ns" type="text" ${nsAttr} ${isEdit ? 'disabled' : ''} />
        </div>
      </div>
      <div class="form-row">
        <label>Data (JSON)</label>
        <textarea id="cm-data" rows="8" placeholder='{"key":"value"}'>${dataValue}</textarea>
      </div>
      <div class="form-actions">
        <button class="button primary" type="submit">${isEdit ? '保存' : '创建'}</button>
      </div>
    </form>
  `, true);

  const form = document.getElementById('cm-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const ns = document.getElementById('cm-ns').value || state.namespace;
      const name = document.getElementById('cm-name').value.trim();
      const dataText = document.getElementById('cm-data').value.trim();
      const payload = { data: dataText ? parseJSONMap(dataText) : {} };
      if (!isEdit) {
        payload.namespace = ns;
        payload.name = name;
      }
      if (isEdit) {
        await requestJSON(`/configmaps/${preset.namespace}/${preset.name}`, { method: 'PUT', body: JSON.stringify(payload) });
        openModal('更新完成', `${preset.namespace}/${preset.name}`);
      } else {
        if (!name) {
          openModal('创建失败', '名称必填');
          return;
        }
        await requestJSON('/configmaps', { method: 'POST', body: JSON.stringify(payload) });
        openModal('创建完成', `${ns}/${name}`);
      }
      renderConfig();
    } catch (err) {
      openModal('操作失败', err.message);
    }
  });
}

async function openSecretDetail(ns, name) {
  try {
    const data = await fetchJSON(`/secrets/${ns}/${name}`);
    const body = renderInfoList([
      ['名称', `${data.namespace}/${data.name}`],
      ['类型', data.type || 'Opaque']
    ]);
    openModal(`Secret 详情 ${ns}/${name}`, body, true);
  } catch (err) {
    openModal('Secret 详情获取失败', err.message);
  }
}

function openSecretForm(mode, preset = {}) {
  const isEdit = mode === 'edit';
  const title = isEdit ? `编辑 Secret ${preset.namespace}/${preset.name}` : '创建 Secret';
  const nameAttr = isEdit ? `value="${preset.name}" disabled` : `value="${preset.name || ''}"`;
  const nsAttr = `value="${preset.namespace || state.namespace}"`;
  const typeValue = preset.type || 'Opaque';
  openModal(title, `
    <form id="secret-form">
      <div class="form-grid">
        <div class="form-row">
          <label>名称</label>
          <input id="secret-name" type="text" ${nameAttr} required />
        </div>
        <div class="form-row">
          <label>命名空间</label>
          <input id="secret-ns" type="text" ${nsAttr} ${isEdit ? 'disabled' : ''} />
        </div>
        <div class="form-row">
          <label>类型</label>
          <input id="secret-type" type="text" value="${typeValue}" placeholder="Opaque" />
        </div>
      </div>
      <div class="form-row">
        <label>StringData (JSON)</label>
        <textarea id="secret-data" rows="8" placeholder='{"username":"admin","password":"pass"}'></textarea>
      </div>
      <div class="form-actions">
        <button class="button primary" type="submit">${isEdit ? '保存' : '创建'}</button>
      </div>
    </form>
  `, true);

  const form = document.getElementById('secret-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const ns = document.getElementById('secret-ns').value || state.namespace;
      const name = document.getElementById('secret-name').value.trim();
      const type = document.getElementById('secret-type').value.trim();
      const dataText = document.getElementById('secret-data').value.trim();
      const payload = {};
      if (!isEdit) {
        payload.namespace = ns;
        payload.name = name;
      }
      if (type) payload.type = type;
      if (dataText) payload.data = parseJSONMap(dataText);

      if (isEdit) {
        await requestJSON(`/secrets/${preset.namespace}/${preset.name}`, { method: 'PUT', body: JSON.stringify(payload) });
        openModal('更新完成', `${preset.namespace}/${preset.name}`);
      } else {
        if (!name) {
          openModal('创建失败', '名称必填');
          return;
        }
        await requestJSON('/secrets', { method: 'POST', body: JSON.stringify(payload) });
        openModal('创建完成', `${ns}/${name}`);
      }
      renderConfig();
    } catch (err) {
      openModal('操作失败', err.message);
    }
  });
}

async function renderConfig() {
  try {
    const ns = state.namespace || 'default';
    const cmQuery = state.search.configmaps || '';
    const secQuery = state.search.secrets || '';
    const cmNamespace = cmQuery ? 'all' : ns;
    const secNamespace = secQuery ? 'all' : ns;
    const [cms, secrets, allCms, allSecrets] = await Promise.all([
      fetchJSON(`/configmaps?namespace=${encodeURIComponent(cmNamespace)}&q=${encodeURIComponent(cmQuery)}`),
      fetchJSON(`/secrets?namespace=${encodeURIComponent(secNamespace)}&q=${encodeURIComponent(secQuery)}`),
      fetchJSON('/configmaps?namespace=all'),
      fetchJSON('/secrets?namespace=all')
    ]);
    const cmSuggestions = (allCms.items || []).map(c => c.name);
    const secSuggestions = (allSecrets.items || []).map(s => s.name);
    const toolbar = `
      <div class="toolbar">
        <input id="cfg-ns" value="${ns}" placeholder="namespace 或 all" />
        <button class="button" id="cfg-apply">切换命名空间</button>
      </div>
    `;
    const cmToolbar = `
      <div class="toolbar">
        <input id="cm-query" list="cm-suggestions" placeholder="搜索 ConfigMap (全局)" value="${cmQuery}" />
        <button class="button" id="cm-search">搜索</button>
        <button class="button primary" id="cm-create">创建 ConfigMap</button>
        ${buildDatalist('cm-suggestions', cmSuggestions)}
      </div>
    `;
    const secToolbar = `
      <div class="toolbar">
        <input id="sec-query" list="sec-suggestions" placeholder="搜索 Secret (全局)" value="${secQuery}" />
        <button class="button" id="sec-search">搜索</button>
        <button class="button primary" id="sec-create">创建 Secret</button>
        ${buildDatalist('sec-suggestions', secSuggestions)}
      </div>
    `;
    const cmRows = (cms.items || []).map(c => [
      c.namespace,
      c.name,
      c.age,
      `<button class="button" data-action="cm-detail" data-name="${c.name}" data-ns="${c.namespace}">详情</button>
       <button class="button" data-action="cm-edit" data-name="${c.name}" data-ns="${c.namespace}">修改</button>
       <button class="button" data-action="cm-delete" data-name="${c.name}" data-ns="${c.namespace}">删除</button>`
    ]);
    const secRows = (secrets.items || []).map(s => [
      s.namespace,
      s.name,
      s.type,
      s.age,
      `<button class="button" data-action="sec-detail" data-name="${s.name}" data-ns="${s.namespace}">详情</button>
       <button class="button" data-action="sec-edit" data-name="${s.name}" data-ns="${s.namespace}">修改</button>
       <button class="button" data-action="sec-delete" data-name="${s.name}" data-ns="${s.namespace}">删除</button>`
    ]);
    const cmTable = renderTable(['命名空间', '名称', '运行时长', '操作'], cmRows);
    const secTable = renderTable(['命名空间', '名称', '类型', '运行时长', '操作'], secRows);
    renderSection('配置管理', `${toolbar}
      <div class="card"><h4>ConfigMaps</h4>${cmToolbar}${cmTable}</div>
      <div class="card" style="margin-top:16px;"><h4>Secrets</h4>${secToolbar}${secTable}</div>`);

    document.getElementById('cfg-apply').addEventListener('click', () => {
      state.namespace = document.getElementById('cfg-ns').value || 'default';
      renderConfig();
    });
    document.getElementById('cm-search').addEventListener('click', () => {
      state.search.configmaps = document.getElementById('cm-query').value.trim();
      renderConfig();
    });
    document.getElementById('sec-search').addEventListener('click', () => {
      state.search.secrets = document.getElementById('sec-query').value.trim();
      renderConfig();
    });
    document.getElementById('cm-create').addEventListener('click', () => openConfigMapForm('create'));
    document.getElementById('sec-create').addEventListener('click', () => openSecretForm('create'));

    content.querySelectorAll('button[data-action="cm-detail"]').forEach(btn => {
      btn.addEventListener('click', () => openConfigMapDetail(btn.dataset.ns, btn.dataset.name));
    });
    content.querySelectorAll('button[data-action="cm-edit"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const data = await fetchJSON(`/configmaps/${btn.dataset.ns}/${btn.dataset.name}`);
          openConfigMapForm('edit', { namespace: btn.dataset.ns, name: btn.dataset.name, data: data.data });
        } catch (err) {
          openModal('获取失败', err.message);
        }
      });
    });
    content.querySelectorAll('button[data-action="cm-delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ns = btn.dataset.ns;
        const name = btn.dataset.name;
        if (!confirm(`确认删除 ${ns}/${name} ?`)) return;
        try {
          await requestJSON(`/configmaps/${ns}/${name}`, { method: 'DELETE' });
          openModal('删除完成', `${ns}/${name}`);
          renderConfig();
        } catch (err) {
          openModal('删除失败', err.message);
        }
      });
    });
    content.querySelectorAll('button[data-action="sec-detail"]').forEach(btn => {
      btn.addEventListener('click', () => openSecretDetail(btn.dataset.ns, btn.dataset.name));
    });
    content.querySelectorAll('button[data-action="sec-edit"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const detail = await fetchJSON(`/secrets/${btn.dataset.ns}/${btn.dataset.name}`);
          openSecretForm('edit', { namespace: btn.dataset.ns, name: btn.dataset.name, type: detail.type });
        } catch (err) {
          openModal('获取失败', err.message);
        }
      });
    });
    content.querySelectorAll('button[data-action="sec-delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ns = btn.dataset.ns;
        const name = btn.dataset.name;
        if (!confirm(`确认删除 ${ns}/${name} ?`)) return;
        try {
          await requestJSON(`/secrets/${ns}/${name}`, { method: 'DELETE' });
          openModal('删除完成', `${ns}/${name}`);
          renderConfig();
        } catch (err) {
          openModal('删除失败', err.message);
        }
      });
    });
  } catch (err) {
    renderSection('配置管理', `<div class="card">加载失败: ${err.message}</div>`);
  }
}

async function openPVCDetail(ns, name) {
  try {
    const data = await fetchJSON(`/pvcs/${ns}/${name}`);
    const body = renderInfoList([
      ['名称', `${data.namespace}/${data.name}`],
      ['状态', badge(data.status)],
      ['StorageClass', data.storage_class || '-'],
      ['容量', data.storage || '-'],
      ['访问模式', data.access_modes || '-'],
      ['绑定卷', data.volume || '-']
    ]);
    openModal(`PVC 详情 ${ns}/${name}`, body, true);
  } catch (err) {
    openModal('PVC 详情获取失败', err.message);
  }
}

function openPVCForm(mode, preset = {}) {
  const isEdit = mode === 'edit';
  const title = isEdit ? `编辑 PVC ${preset.namespace}/${preset.name}` : '创建 PVC';
  const nameAttr = isEdit ? `value="${preset.name}" disabled` : `value="${preset.name || ''}"`;
  const nsAttr = `value="${preset.namespace || state.namespace}"`;
  const classValue = preset.storage_class || '';
  const sizeValue = preset.size || '';
  const accessValue = preset.access_modes || 'ReadWriteOnce';
  openModal(title, `
    <form id="pvc-form">
      <div class="form-grid">
        <div class="form-row">
          <label>名称</label>
          <input id="pvc-name" type="text" ${nameAttr} required />
        </div>
        <div class="form-row">
          <label>命名空间</label>
          <input id="pvc-ns" type="text" ${nsAttr} ${isEdit ? 'disabled' : ''} />
        </div>
        <div class="form-row">
          <label>StorageClass</label>
          <input id="pvc-class" type="text" value="${classValue}" placeholder="standard" />
        </div>
        <div class="form-row">
          <label>容量</label>
          <input id="pvc-size" type="text" value="${sizeValue}" placeholder="10Gi" />
        </div>
      </div>
      <div class="form-row">
        <label>访问模式 (ReadWriteOnce,ReadWriteMany)</label>
        <input id="pvc-access" type="text" value="${accessValue}" />
      </div>
      <div class="form-actions">
        <button class="button primary" type="submit">${isEdit ? '保存' : '创建'}</button>
      </div>
    </form>
  `, true);

  const form = document.getElementById('pvc-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const ns = document.getElementById('pvc-ns').value || state.namespace;
      const name = document.getElementById('pvc-name').value.trim();
      const payload = {
        storage_class: document.getElementById('pvc-class').value.trim(),
        size: document.getElementById('pvc-size').value.trim(),
        access_modes: parseListInput(document.getElementById('pvc-access').value)
      };
      if (!isEdit) {
        payload.namespace = ns;
        payload.name = name;
      }
      if (isEdit) {
        await requestJSON(`/pvcs/${preset.namespace}/${preset.name}`, { method: 'PUT', body: JSON.stringify(payload) });
        openModal('更新完成', `${preset.namespace}/${preset.name}`);
      } else {
        if (!name || !payload.size) {
          openModal('创建失败', '名称和容量必填');
          return;
        }
        await requestJSON('/pvcs', { method: 'POST', body: JSON.stringify(payload) });
        openModal('创建完成', `${ns}/${name}`);
      }
      renderStorage();
    } catch (err) {
      openModal('操作失败', err.message);
    }
  });
}

async function renderStorage() {
  try {
    const ns = state.namespace || 'default';
    const query = state.search.pvcs || '';
    const listNamespace = query ? 'all' : ns;
    const [pvcs, allPvcs] = await Promise.all([
      fetchJSON(`/pvcs?namespace=${encodeURIComponent(listNamespace)}&q=${encodeURIComponent(query)}`),
      fetchJSON('/pvcs?namespace=all')
    ]);
    const suggestions = (allPvcs.items || []).map(p => p.name);
    const toolbar = `
      <div class="toolbar">
        <input id="pvc-ns-filter" value="${ns}" placeholder="namespace 或 all" />
        <input id="pvc-query" list="pvc-suggestions" placeholder="搜索 PVC (全局)" value="${query}" />
        <button class="button" id="pvc-search">搜索</button>
        <button class="button" id="pvc-refresh">刷新</button>
        <button class="button primary" id="pvc-create">创建 PVC</button>
        ${buildDatalist('pvc-suggestions', suggestions)}
      </div>
    `;
    const rows = (pvcs.items || []).map(p => [
      p.namespace,
      p.name,
      badge(p.status),
      p.storage,
      p.storage_class || '-',
      p.access || '-',
      p.age,
      `<button class="button" data-action="pvc-detail" data-name="${p.name}" data-ns="${p.namespace}">详情</button>
       <button class="button" data-action="pvc-edit" data-name="${p.name}" data-ns="${p.namespace}">修改</button>
       <button class="button" data-action="pvc-delete" data-name="${p.name}" data-ns="${p.namespace}">删除</button>`
    ]);
    const table = renderTable(['命名空间', '名称', '状态', '容量', 'StorageClass', '访问模式', '运行时长', '操作'], rows);
    renderSection('存储 (PVC)', `${toolbar}<div class="card">${table}</div>`);

    document.getElementById('pvc-search').addEventListener('click', () => {
      state.namespace = document.getElementById('pvc-ns-filter').value || 'default';
      state.search.pvcs = document.getElementById('pvc-query').value.trim();
      renderStorage();
    });
    document.getElementById('pvc-refresh').addEventListener('click', renderStorage);
    document.getElementById('pvc-create').addEventListener('click', () => openPVCForm('create'));

    content.querySelectorAll('button[data-action="pvc-detail"]').forEach(btn => {
      btn.addEventListener('click', () => openPVCDetail(btn.dataset.ns, btn.dataset.name));
    });
    content.querySelectorAll('button[data-action="pvc-edit"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const detail = await fetchJSON(`/pvcs/${btn.dataset.ns}/${btn.dataset.name}`);
          openPVCForm('edit', {
            namespace: btn.dataset.ns,
            name: btn.dataset.name,
            storage_class: detail.storage_class,
            size: detail.storage,
            access_modes: detail.access_modes
          });
        } catch (err) {
          openModal('获取失败', err.message);
        }
      });
    });
    content.querySelectorAll('button[data-action="pvc-delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ns = btn.dataset.ns;
        const name = btn.dataset.name;
        if (!confirm(`确认删除 ${ns}/${name} ?`)) return;
        try {
          await requestJSON(`/pvcs/${ns}/${name}`, { method: 'DELETE' });
          openModal('删除完成', `${ns}/${name}`);
          renderStorage();
        } catch (err) {
          openModal('删除失败', err.message);
        }
      });
    });
  } catch (err) {
    renderSection('存储 (PVC)', `<div class="card">加载失败: ${err.message}</div>`);
  }
}

async function renderHelm() {
  try {
    const [repos, releases, localCharts] = await Promise.all([
      fetchJSON('/helm/repos'),
      fetchJSON(`/helm/releases?namespace=${state.namespace}`),
      fetchJSON('/helm/charts/local')
    ]);
    const repoRows = repos.items.map(r => [r.name, r.url]);
    const repoTable = renderTable(['名称', 'URL'], repoRows);
    const releaseRows = releases.items.map(r => {
      const status = r.health_status || r.status;
      const statusBadge = badge(status, r.health_reason || '');
      const replicas = r.replicas || '-';
      const chartVersion = r.chart_version || '-';
      const localAttr = r.local ? 'true' : 'false';
      return [
        r.name,
        r.namespace,
        r.revision,
        replicas,
        statusBadge,
        `${r.chart}@${chartVersion}`,
        r.updated,
        `<button class="button" data-action="helm-rollback-prev" data-release="${r.name}" data-ns="${r.namespace}" data-rev="${r.revision}">回滚上一个版本</button>
         <button class="button" data-action="helm-edit" data-chart="${r.chart}" data-version="${chartVersion}" data-local="${localAttr}">编辑文件</button>
         <button class="button" data-action="helm-delete-version" data-chart="${r.chart}" data-version="${chartVersion}" data-local="${localAttr}">删除版本</button>
         <button class="button" data-action="helm-uninstall" data-release="${r.name}" data-ns="${r.namespace}">卸载</button>`
      ];
    });
    const releaseTable = renderTable(['Release', '命名空间', 'Revision', '副本', '状态', 'Chart', '更新时间', '操作'], releaseRows);

    const localItems = localCharts.items || [];
    const localRows = localItems.map(c => [
      c.name,
      c.versions.join(', '),
      `<button class="button" data-action="local-open" data-name="${c.name}" data-versions="${c.versions.join(',')}">编辑</button>`
    ]);
    const localTable = renderTable(['Chart', '版本列表', '操作'], localRows);

    const actions = `
      <div class="toolbar">
        <input id="helm-query" placeholder="搜索 Chart" />
        <button class="button" id="helm-search">搜索</button>
        <button class="button primary" id="add-repo">新增仓库</button>
      </div>
    `;

    renderSection('Helm 应用市场', `${actions}
      <div class="card"><h4>仓库</h4>${repoTable}</div>
      <div class="card" style="margin-top:16px;"><h4>Release</h4>${releaseTable}</div>
      <div class="card" style="margin-top:16px;"><h4>本地 Charts</h4>
        <div class="toolbar">
          <input type="file" id="chart-upload" accept=".tgz,.tar.gz" />
          <button class="button" id="local-refresh">刷新</button>
        </div>
        ${localTable}
        <div id="local-editor" style="margin-top:12px;"></div>
      </div>
      <div class="card" style="margin-top:16px;"><h4>搜索结果</h4><div id="helm-charts">请输入关键字并搜索</div></div>`);

    document.getElementById('add-repo').addEventListener('click', async () => {
      const name = prompt('仓库名称');
      const url = prompt('仓库 URL');
      if (!name || !url) return;
      try {
        await request('/helm/repos', { method: 'POST', body: JSON.stringify({ name, url }) });
        renderHelm();
      } catch (err) {
        openModal('添加失败', err.message);
      }
    });

    document.getElementById('helm-search').addEventListener('click', async () => {
      const query = document.getElementById('helm-query').value || '';
      try {
        const charts = await fetchJSON(`/helm/charts?q=${encodeURIComponent(query)}`);
        const chartRows = charts.items.map(c => [
          `${c.repo}/${c.name}`,
          c.version,
          c.app_version,
          c.description || '-',
          `<button class="button" data-action="helm-install" data-chart="${c.repo}/${c.name}">安装</button>`
        ]);
        const chartTable = renderTable(['Chart', '版本', 'App', '描述', '操作'], chartRows);
        document.getElementById('helm-charts').innerHTML = chartTable;
        content.querySelectorAll('button[data-action="helm-install"]').forEach(btn => {
          btn.addEventListener('click', async () => {
            const chart = btn.dataset.chart;
            const release = prompt('Release 名称');
            if (!release) return;
            const ns = prompt('命名空间', state.namespace) || state.namespace;
            const values = prompt('values.yaml (可选)');
            try {
              await request('/helm/install', {
                method: 'POST',
                body: JSON.stringify({ release_name: release, chart, namespace: ns, values_yaml: values || '' })
              });
              openModal('安装成功', `${release} -> ${chart}`);
              renderHelm();
            } catch (err) {
              openModal('安装失败', err.message);
            }
          });
        });
      } catch (err) {
        openModal('搜索失败', err.message);
      }
    });

    content.querySelectorAll('button[data-action="helm-uninstall"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const release = btn.dataset.release;
        const ns = btn.dataset.ns;
        if (!confirm(`确认卸载 ${release} ?`)) return;
        try {
          await request('/helm/uninstall', { method: 'POST', body: JSON.stringify({ release, namespace: ns }) });
          openModal('卸载完成', release);
          renderHelm();
        } catch (err) {
          openModal('卸载失败', err.message);
        }
      });
    });

    content.querySelectorAll('button[data-action="helm-rollback-prev"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const release = btn.dataset.release;
        const ns = btn.dataset.ns;
        const currentRev = parseInt(btn.dataset.rev || '0', 10);
        const target = currentRev - 1;
        if (target < 1) {
          openModal('无法回滚', '当前已是最早版本');
          return;
        }
        try {
          await request('/helm/rollback', { method: 'POST', body: JSON.stringify({ release, namespace: ns, revision: target }) });
          openModal('回滚完成', `${release} -> revision ${target}`);
          renderHelm();
        } catch (err) {
          openModal('回滚失败', err.message);
        }
      });
    });

    content.querySelectorAll('button[data-action="helm-edit"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const isLocal = btn.dataset.local === 'true';
        const name = btn.dataset.chart;
        const version = btn.dataset.version;
        if (!isLocal) {
          openModal('提示', '该 Release 不是本地 Chart，无法编辑');
          return;
        }
        await loadLocalEditor(name, version);
      });
    });

    content.querySelectorAll('button[data-action="helm-delete-version"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const isLocal = btn.dataset.local === 'true';
        const name = btn.dataset.chart;
        const version = btn.dataset.version;
        if (!isLocal) {
          openModal('提示', '该 Chart 不是本地版本，无法删除');
          return;
        }
        if (!confirm(`确认删除本地版本 ${name}@${version} ?`)) return;
        try {
          await requestJSON(`/helm/charts/local/${name}/${version}`, { method: 'DELETE' });
          openModal('删除完成', `${name}@${version}`);
          renderHelm();
        } catch (err) {
          openModal('删除失败', err.message);
        }
      });
    });

    document.getElementById('local-refresh').addEventListener('click', renderHelm);

    document.getElementById('chart-upload').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const form = new FormData();
      form.append('file', file);
      try {
        const res = await request('/helm/charts/upload', { method: 'POST', body: form });
        if (!res.ok) {
          const errPayload = await res.json().catch(() => ({}));
          throw new Error(errPayload.error || res.statusText);
        }
        const data = await res.json();
        openModal('上传成功', `${data.name}@${data.version}`);
        renderHelm();
      } catch (err) {
        openModal('上传失败', err.message);
      }
    });

    content.querySelectorAll('button[data-action="local-open"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const name = btn.dataset.name;
        const versions = (btn.dataset.versions || '').split(',').filter(Boolean);
        const latest = versions[versions.length - 1] || '';
        const version = prompt('选择版本', latest) || '';
        if (!version) return;
        await loadLocalEditor(name, version);
      });
    });
  } catch (err) {
    renderSection('Helm 应用市场', `<div class="card">加载失败: ${err.message}</div>`);
  }
}

async function loadLocalEditor(name, version) {
  try {
    const data = await fetchJSON(`/helm/charts/local/${name}/${version}/files`);
    state.helmLocal = { name, version, filePath: '' };
    const fileButtons = data.items.map(path => `<button class="button" data-action="local-file" data-path="${path}">${path}</button>`).join('');
    const editor = `
      <div class="card">
        <h4>编辑 ${name}@${version}</h4>
        <div class="file-list">${fileButtons}</div>
        <textarea id="local-file-content" rows="16" placeholder="选择文件进行编辑"></textarea>
        <div class="toolbar">
          <button class="button" id="local-save-file">保存文件</button>
          <button class="button" id="local-save-version">保存为新版本</button>
          <button class="button primary" id="local-install">部署此版本</button>
        </div>
      </div>
    `;
    document.getElementById('local-editor').innerHTML = editor;

    document.querySelectorAll('button[data-action="local-file"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const filePath = btn.dataset.path;
        const fileData = await fetchJSON(`/helm/charts/local/${name}/${version}/file?path=${encodeURIComponent(filePath)}`);
        document.getElementById('local-file-content').value = fileData.content || '';
        state.helmLocal.filePath = filePath;
      });
    });

    document.getElementById('local-save-file').addEventListener('click', async () => {
      if (!state.helmLocal.filePath) {
        openModal('提示', '请选择要保存的文件');
        return;
      }
      const content = document.getElementById('local-file-content').value;
      await requestJSON(`/helm/charts/local/${name}/${version}/file?path=${encodeURIComponent(state.helmLocal.filePath)}`, {
        method: 'PUT',
        body: JSON.stringify({ content })
      });
      openModal('保存成功', state.helmLocal.filePath);
    });

    document.getElementById('local-save-version').addEventListener('click', async () => {
      const newVersion = prompt('新版本号（可选）', '');
      const payload = await requestJSON(`/helm/charts/local/${name}/${version}/save`, {
        method: 'POST',
        body: JSON.stringify({ new_version: newVersion })
      });
      openModal('版本已生成', `${name}@${payload.version}`);
      await loadLocalEditor(name, payload.version);
      renderHelm();
    });

    document.getElementById('local-install').addEventListener('click', async () => {
      const release = prompt('Release 名称');
      if (!release) return;
      const ns = prompt('命名空间', state.namespace) || state.namespace;
      const values = prompt('values.yaml (可选)');
      await requestJSON('/helm/install', {
        method: 'POST',
        body: JSON.stringify({ release_name: release, chart: `local:${name}@${version}`, namespace: ns, values_yaml: values || '' })
      });
      openModal('部署成功', `${release} -> ${name}@${version}`);
      renderHelm();
    });
  } catch (err) {
    openModal('加载失败', err.message);
  }
}

function renderView(view) {
  state.view = view;
  setActiveNav(view);
  if (view === 'dashboard') return renderDashboard();
  if (view === 'clusters') return renderClusters();
  if (view === 'nodes') return renderNodes();
  if (view === 'workloads') return renderWorkloads();
  if (view === 'pods') return renderPods();
  if (view === 'services') return renderServices();
  if (view === 'storage') return renderStorage();
  if (view === 'config') return renderConfig();
  if (view === 'helm') return renderHelm();
}

window.addEventListener('DOMContentLoaded', () => {
  const roleSelect = document.getElementById('role-select');
  if (roleSelect) {
    roleSelect.addEventListener('change', (e) => {
      state.role = e.target.value || 'readonly';
    });
  }
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => renderView(btn.dataset.view));
  });
  renderView('dashboard');
});
