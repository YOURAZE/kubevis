const API_BASE = '/api';
const AUTH_KEY = 'kubevis-auth';
const HELM_REMARKS_KEY = 'kubevis-helm-remarks';

const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalClose = document.getElementById('modal-close');

let modalCleanup = null;
const editorState = { name: '', version: '', filePath: '' };

function readAuth(storage) {
  try {
    const raw = storage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

function getAuthState() {
  return readAuth(localStorage) || readAuth(sessionStorage) || null;
}

function ensureAuthenticated() {
  const auth = getAuthState();
  if (!auth || !auth.token) {
    window.location.href = '/login.html';
    return null;
  }
  return auth;
}

function openModal(title, body, asHtml = false, onClose = null, icon = '', subtitle = '') {
  let html = '';
  if (icon) {
    html += `<span class="modal-title-icon">${icon}</span>`;
  }
  html += `<span>${title}</span>`;
  if (subtitle) {
    html += `<small class="modal-subtitle">${subtitle}</small>`;
  }
  modalTitle.innerHTML = html;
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

function request(path, options = {}) {
  const auth = getAuthState();
  const headers = Object.assign({
    'Content-Type': 'application/json'
  }, options.headers || {});
  if (auth && auth.token && !Object.prototype.hasOwnProperty.call(headers, 'Authorization')) {
    headers.Authorization = `Bearer ${auth.token}`;
  }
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

function loadHelmRemarks() {
  try {
    const raw = localStorage.getItem(HELM_REMARKS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (err) {
    return {};
  }
}

function setHelmRemark(name, version, remark) {
  if (!remark) return;
  const remarks = loadHelmRemarks();
  remarks[`${name}@${version}`] = remark;
  try {
    localStorage.setItem(HELM_REMARKS_KEY, JSON.stringify(remarks));
  } catch (err) {
    // ignore
  }
}

function highlightYAML(text) {
  const escapeHTML = (str) => str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const applyToken = (line, regex, cls) => {
    return line.split(/(<[^>]+>)/g).map(segment => {
      if (segment.startsWith('<') && segment.endsWith('>')) return segment;
      return segment.replace(regex, (match) => `<span class="${cls}">${match}</span>`);
    }).join('');
  };

  const lines = (text || '').split('\n').map((raw) => {
    const escaped = escapeHTML(raw);
    const commentIndex = escaped.indexOf('#');
    let codePart = escaped;
    let commentPart = '';
    if (commentIndex >= 0) {
      codePart = escaped.slice(0, commentIndex);
      commentPart = escaped.slice(commentIndex);
    }
    codePart = codePart.replace(/^(\s*)([^:\s][^:]*?)(\s*):/, (m, indent, key, space) => {
      return `${indent}<span class="tok-key">${key}</span>${space}:`;
    });
    codePart = applyToken(codePart, /(\"[^\"]*\"|\'[^\']*\')/g, 'tok-string');
    codePart = applyToken(codePart, /\b(true|false|null)\b/gi, 'tok-bool');
    codePart = applyToken(codePart, /\b\d+(\.\d+)?\b/g, 'tok-number');
    if (commentPart) {
      commentPart = `<span class="tok-comment">${commentPart}</span>`;
    }
    return `${codePart}${commentPart}`;
  });
  return lines.join('\n');
}

function buildFileTree(paths) {
  const root = { name: '', path: '', type: 'dir', children: [] };
  const findChild = (node, name) => node.children.find(c => c.name === name);
  paths.forEach((path) => {
    const segments = path.split('/').filter(Boolean);
    let current = root;
    segments.forEach((seg, idx) => {
      const isFile = idx === segments.length - 1;
      let child = findChild(current, seg);
      if (!child) {
        child = {
          name: seg,
          path: current.path ? `${current.path}/${seg}` : seg,
          type: isFile ? 'file' : 'dir',
          children: []
        };
        current.children.push(child);
      }
      current = child;
    });
  });
  const sortTree = (node) => {
    node.children.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    node.children.forEach(sortTree);
  };
  sortTree(root);
  return root;
}

function renderFileTree(node) {
  if (!node.children || node.children.length === 0) return '';
  return node.children.map(child => {
    if (child.type === 'dir') {
      return `
        <div class="file-node folder" data-type="dir" data-path="${child.path}">
          <span class="caret">▸</span>
          <span class="folder-icon">📁</span>
          <span class="name">${child.name}</span>
        </div>
        <div class="file-children">${renderFileTree(child)}</div>
      `;
    }
    return `
      <div class="file-node file" data-type="file" data-path="${child.path}">
        <span class="file-icon">📄</span>
        <span class="name">${child.name}</span>
      </div>
    `;
  }).join('');
}

function filterFileTree(query, treeEl) {
  const nodes = Array.from(treeEl.querySelectorAll('.file-node'));
  if (!query) {
    nodes.forEach(node => node.classList.remove('hidden'));
    treeEl.querySelectorAll('.file-children').forEach(el => el.classList.remove('hidden'));
    return;
  }
  nodes.forEach(node => {
    const path = node.dataset.path || '';
    const matches = path.toLowerCase().includes(query.toLowerCase());
    node.classList.toggle('hidden', !matches);
  });
  treeEl.querySelectorAll('.file-children').forEach(children => {
    const hasVisible = Array.from(children.querySelectorAll('.file-node'))
      .some(node => !node.classList.contains('hidden'));
    children.classList.toggle('hidden', !hasVisible);
  });
  treeEl.querySelectorAll('.file-node.folder').forEach(folder => {
    const children = folder.nextElementSibling;
    if (!children) return;
    const hasVisible = Array.from(children.querySelectorAll('.file-node'))
      .some(node => !node.classList.contains('hidden'));
    if (hasVisible) {
      folder.classList.add('open');
      children.classList.remove('hidden');
    }
  });
}

async function loadEditor(name, version) {
  const root = document.getElementById('helm-editor-root');
  const data = await fetchJSON(`/helm/charts/local/${name}/${version}/files`);
  editorState.name = name;
  editorState.version = version;
  editorState.filePath = '';
  const tree = buildFileTree(data.items || []);
  const treeHtml = renderFileTree(tree);
  root.innerHTML = `
    <div class="card helm-editor">
      <div class="editor-toolbar">
        <div class="editor-toolbar-actions">
          <span class="editor-version">当前版本：${version}</span>
          <button class="button primary" id="helm-save-version">保存新版本</button>
        </div>
      </div>
      <div class="editor-layout">
        <div class="file-panel">
          <div class="panel-title">Chart 资源目录</div>
          <input id="helm-file-search" type="search" placeholder="输入关键字" />
          <div id="helm-file-tree" class="file-tree">${treeHtml}</div>
        </div>
        <div class="editor-panel">
          <div class="editor-header">
            <div class="editor-title"><span class="file-pill" id="helm-file-name">请选择文件</span></div>
            <div class="editor-actions">
              <button class="button" id="helm-reset-file">撤销编辑</button>
            </div>
          </div>
          <div class="code-editor">
            <pre id="helm-code-highlight" class="code-highlight"></pre>
            <textarea id="local-file-content" rows="18" placeholder="选择文件进行编辑"></textarea>
          </div>
          <div class="editor-footer">
            <div class="editor-hint">保存将创建新版本，版本号必填。</div>
            <div class="editor-footer-actions">
              <button class="button primary" id="helm-save-version-bottom">保存</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const treeEl = document.getElementById('helm-file-tree');
  const fileNameEl = document.getElementById('helm-file-name');
  const contentEl = document.getElementById('local-file-content');
  const highlightEl = document.getElementById('helm-code-highlight');
  const highlightConfig = { maxChars: 40000, maxLines: 1200, delay: 120 };
  let highlightTimer = null;
  const updateHighlight = () => {
    const text = contentEl.value || '';
    const lineCount = text.split('\n').length;
    if (text.length > highlightConfig.maxChars || lineCount > highlightConfig.maxLines) {
      highlightEl.textContent = text;
      return;
    }
    highlightEl.innerHTML = `${highlightYAML(text)}\n`;
  };
  const scheduleHighlight = () => {
    if (highlightTimer) clearTimeout(highlightTimer);
    highlightTimer = setTimeout(updateHighlight, highlightConfig.delay);
  };

  const openFile = async (filePath) => {
    if (!filePath) return;
    const fileData = await fetchJSON(`/helm/charts/local/${name}/${version}/file?path=${encodeURIComponent(filePath)}`);
    contentEl.value = fileData.content || '';
    updateHighlight();
    editorState.filePath = filePath;
    fileNameEl.textContent = filePath;
  };

  treeEl.addEventListener('click', async (e) => {
    const node = e.target.closest('.file-node');
    if (!node) return;
    if (node.dataset.type === 'dir') {
      node.classList.toggle('open');
      const children = node.nextElementSibling;
      if (children) children.classList.toggle('hidden');
      return;
    }
    await openFile(node.dataset.path);
  });

  document.getElementById('helm-file-search').addEventListener('input', (e) => {
    filterFileTree(e.target.value, treeEl);
  });

  document.getElementById('helm-reset-file').addEventListener('click', async () => {
    if (!editorState.filePath) return;
    await openFile(editorState.filePath);
  });

  contentEl.addEventListener('input', scheduleHighlight);
  contentEl.addEventListener('scroll', () => {
    highlightEl.scrollTop = contentEl.scrollTop;
    highlightEl.scrollLeft = contentEl.scrollLeft;
  });

  const openSaveModal = () => {
    if (!editorState.filePath) {
      openModal('提示', '请选择要保存的文件');
      return;
    }
    openModal('保存为新版本', `
      <form id="helm-version-form">
        <div class="form-grid">
          <div class="form-row">
            <label>Chart 版本号 *</label>
            <input id="helm-new-version" type="text" placeholder="v1.2.3" required />
          </div>
          <div class="form-row">
            <label>备注</label>
            <input id="helm-version-remark" type="text" placeholder="可选填写本次修改说明" />
          </div>
        </div>
        <div class="form-actions">
          <button class="button" type="button" id="helm-version-cancel">取消</button>
          <button class="button primary" type="submit">确定</button>
        </div>
      </form>
    `, true, null, '📝', '请填写新的 Chart 版本号');

    document.getElementById('helm-version-cancel').addEventListener('click', closeModal);
    const form = document.getElementById('helm-version-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const newVersion = document.getElementById('helm-new-version').value.trim();
      const remark = document.getElementById('helm-version-remark').value.trim();
      if (!newVersion) {
        openModal('保存失败', 'Chart 版本号必填');
        return;
      }
      try {
        const content = contentEl.value;
        await request(`/helm/charts/local/${name}/${version}/file?path=${encodeURIComponent(editorState.filePath)}`, {
          method: 'PUT',
          body: JSON.stringify({ content })
        });
        const payload = await requestJSON(`/helm/charts/local/${name}/${version}/save`, {
          method: 'POST',
          body: JSON.stringify({ new_version: newVersion })
        });
        setHelmRemark(name, payload.version, remark);
        openModal('版本已生成', `${name}@${payload.version}`);
        loadEditor(name, payload.version);
      } catch (err) {
        openModal('保存失败', err.message);
      }
    });
  };

  document.getElementById('helm-save-version').addEventListener('click', openSaveModal);
  document.getElementById('helm-save-version-bottom').addEventListener('click', openSaveModal);
}

function getQueryParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    name: params.get('name') || '',
    version: params.get('version') || ''
  };
}

document.getElementById('helm-editor-back').addEventListener('click', () => {
  window.location.href = '/';
});

const auth = ensureAuthenticated();
if (auth) {
  const { name, version } = getQueryParams();
  if (!name || !version) {
    openModal('加载失败', '缺少 Chart 名称或版本号');
  } else {
    loadEditor(name, version).catch((err) => openModal('加载失败', err.message));
  }
}
