(() => {
  'use strict';

  const script = document.currentScript;
  const BASE = new URL('.', script.src);
  const STORAGE_KEY = 'fiction-cabinet-pass-v1';
  const CHECK_AAD = 'check';
  const count = new Intl.NumberFormat('zh-CN');

  const state = {
    manifest: null,
    key: null,
    generation: 0,
    bar: null,
    dialog: null,
    input: null,
    error: null,
    submit: null,
    remember: null,
    toggle: null,
    status: null,
  };
  const cache = new Map();

  const decode = (value) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
  const normalize = (value) => String(value ?? '').normalize('NFKC').trim().toLowerCase().replace(/[\s-]+/gu, '');

  async function loadManifest() {
    if (state.manifest) return state.manifest;
    const response = await fetch(new URL('manifest.json', BASE), { cache: 'no-cache' });
    if (!response.ok) throw new Error('托管清单读取失败（HTTP ' + response.status + '）');
    state.manifest = await response.json();
    return state.manifest;
  }

  async function deriveKey(passphrase) {
    const manifest = await loadManifest();
    const material = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(normalize(passphrase)), 'PBKDF2', false, ['deriveKey'],
    );
    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: decode(manifest.kdf.salt),
        iterations: manifest.kdf.iterations,
        hash: manifest.kdf.hash,
      },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt'],
    );
  }

  async function decrypt(key, bytes, iv, aad) {
    return crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: decode(iv), additionalData: new TextEncoder().encode(aad) },
      key,
      bytes,
    );
  }

  async function verify(key) {
    const manifest = await loadManifest();
    const response = await fetch(new URL(manifest.check.file, BASE), { cache: 'force-cache' });
    if (!response.ok) throw new Error('托管校验文件读取失败');
    const plain = await decrypt(key, await response.arrayBuffer(), manifest.check.iv, CHECK_AAD);
    return new TextDecoder().decode(plain) === 'fiction-cabinet-v1';
  }

  async function unlock(passphrase, remember = true) {
    if (!passphrase || !normalize(passphrase)) throw new Error('请输入阅读口令。');
    if (!crypto?.subtle) throw new Error('当前页面不是安全上下文，浏览器已禁用解密功能。');
    setBusy('正在验证口令…');
    let key;
    try {
      key = await deriveKey(passphrase);
      if (!(await verify(key))) throw new Error('口令不正确。');
    } catch (error) {
      setBusy('');
      throw error?.name === 'OperationError' ? new Error('口令不正确。') : error;
    }
    state.key = key;
    state.generation += 1;
    cache.clear();
    try {
      if (remember) localStorage.setItem(STORAGE_KEY, normalize(passphrase));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Private modes can refuse storage; the passphrase still works for this tab.
    }
    setBusy('');
    renderBar();
    window.dispatchEvent(new CustomEvent('hosted-unlocked'));
    return true;
  }

  function lock() {
    state.key = null;
    state.generation += 1;
    cache.clear();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage failures.
    }
    renderBar();
    window.dispatchEvent(new CustomEvent('hosted-locked'));
  }

  async function get(id) {
    await boot;
    if (!state.key) throw new Error('请先输入阅读口令。');
    if (cache.has(id)) return cache.get(id);
    const task = (async () => {
      const manifest = await loadManifest();
      const entry = manifest.games?.[id];
      if (!entry) throw new Error('没有这个游戏的托管包。');
      const generation = state.generation;
      const response = await fetch(new URL(entry.file + '?v=' + encodeURIComponent(manifest.builtAt), BASE));
      if (!response.ok) throw new Error('托管包下载失败（HTTP ' + response.status + '）');
      const bytes = await response.arrayBuffer();
      let plain;
      try {
        plain = await decrypt(state.key, bytes, entry.iv, 'bundle:' + id);
      } catch {
        throw new Error('托管包无法解密，口令可能已更换。');
      }
      if (generation !== state.generation) throw new Error('阅读口令已锁定，请重新解锁。');
      if (typeof DecompressionStream !== 'function') throw new Error('当前浏览器不支持解压，请升级浏览器。');
      const text = await new Response(
        new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip')),
      ).text();
      return JSON.parse(text);
    })();
    cache.set(id, task);
    try {
      return await task;
    } catch (error) {
      cache.delete(id);
      throw error;
    }
  }

  function setBusy(text) {
    if (!state.status) return;
    state.status.textContent = text || (state.key ? unlockedText() : lockedText());
  }

  function lockedText() {
    return '全文已加密托管 · 输入一次阅读口令，手机也能读';
  }

  function unlockedText() {
    const manifest = state.manifest;
    return manifest
      ? '托管全文已解锁 · ' + count.format(manifest.totalRecords) + ' 条文字 / ' + count.format(manifest.totalPairs) + ' 条中英配对'
      : '托管全文已解锁';
  }

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function mount() {
    if (state.bar) return;
    const header = document.querySelector('header.masthead');
    if (!header) return;

    const bar = make('div', 'hosted-bar');
    bar.id = 'hosted-bar';
    const status = make('span', 'hosted-state', lockedText());
    status.id = 'hosted-state';
    status.setAttribute('aria-live', 'polite');
    const toggle = make('button', 'quiet', '解锁全文');
    toggle.type = 'button';
    toggle.addEventListener('click', () => {
      if (state.key) lock();
      else openDialog();
    });
    bar.append(status, toggle);
    header.insertAdjacentElement('afterend', bar);

    const dialog = make('dialog', 'hosted-dialog');
    dialog.id = 'hosted-dialog';
    dialog.setAttribute('aria-labelledby', 'hosted-title');
    const form = make('form', 'hosted-form');
    form.noValidate = true;
    const close = make('button', 'quiet close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', '关闭');
    close.addEventListener('click', () => dialog.close());
    const title = make('h2', '', '阅读口令');
    title.id = 'hosted-title';
    const intro = make('p', 'hosted-intro',
      '游戏正文以 AES-256-GCM 密文存放在博客上，只有输入口令的浏览器才能解密。口令只保存在你勾选的设备上，不会发送到服务器。游戏文本版权归原作者，托管包仅供个人阅读。');
    const label = make('label', 'hosted-field', '口令');
    const input = document.createElement('input');
    input.type = 'password';
    input.autocomplete = 'current-password';
    input.spellcheck = false;
    input.autocapitalize = 'none';
    input.inputMode = 'text';
    input.placeholder = '例如 0000-0000-0000-0000-0000';
    label.append(input);
    const rememberLabel = make('label', 'hosted-remember');
    const remember = document.createElement('input');
    remember.type = 'checkbox';
    remember.checked = true;
    rememberLabel.append(remember, document.createTextNode(' 在此设备记住口令'));
    const error = make('p', 'hosted-error');
    error.setAttribute('role', 'alert');
    const actions = make('div', 'hosted-actions');
    const cancel = make('button', 'quiet', '取消');
    cancel.type = 'button';
    cancel.addEventListener('click', () => dialog.close());
    const submit = make('button', 'primary', '解锁');
    submit.type = 'submit';
    actions.append(cancel, submit);
    form.append(close, title, intro, label, rememberLabel, error, actions);
    dialog.append(form);
    document.body.append(dialog);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      error.textContent = '';
      submit.disabled = true;
      error.textContent = '正在验证口令…';
      try {
        await unlock(input.value, remember.checked);
        input.value = '';
        error.textContent = '';
        dialog.close();
      } catch (reason) {
        error.textContent = reason?.message || '解锁失败，请重试。';
      } finally {
        submit.disabled = false;
      }
    });

    state.bar = bar;
    state.status = status;
    state.toggle = toggle;
    state.dialog = dialog;
    state.input = input;
    state.error = error;
    state.submit = submit;
    state.remember = remember;
    renderBar();
  }

  function openDialog() {
    mount();
    if (!state.dialog) return;
    state.error.textContent = '';
    state.input.value = '';
    if (typeof state.dialog.showModal === 'function') state.dialog.showModal();
    else state.dialog.setAttribute('open', '');
    setTimeout(() => state.input?.focus(), 40);
  }

  function renderBar() {
    if (!state.bar) return;
    const unlocked = Boolean(state.key);
    state.toggle.textContent = unlocked ? '锁定' : '解锁全文';
    state.toggle.setAttribute('aria-pressed', String(unlocked));
    state.status.textContent = unlocked ? unlockedText() : lockedText();
    state.bar.dataset.state = unlocked ? 'unlocked' : 'locked';
  }

  const boot = (async () => {
    try {
      await loadManifest();
      let saved = null;
      try {
        saved = localStorage.getItem(STORAGE_KEY);
      } catch {
        saved = null;
      }
      if (saved) {
        try {
          const key = await deriveKey(saved);
          if (await verify(key)) {
            state.key = key;
            state.generation += 1;
          } else {
            localStorage.removeItem(STORAGE_KEY);
          }
        } catch {
          try {
            localStorage.removeItem(STORAGE_KEY);
          } catch {
            // Ignore storage failures.
          }
        }
      }
    } catch {
      // The bar still offers a manual retry through the dialog.
    }
    mount();
  })();

  window.HOSTED_CORPUS = {
    ready: () => boot,
    isUnlocked: () => Boolean(state.key),
    unlock,
    lock,
    get,
    manifest: () => state.manifest,
    open: openDialog,
  };
})();
