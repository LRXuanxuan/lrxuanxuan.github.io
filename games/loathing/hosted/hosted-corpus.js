(() => {
  'use strict';

  const script = document.currentScript;
  const BASE = new URL('.', script.src);
  let manifest = null;
  const cache = new Map();

  async function loadManifest() {
    if (manifest) return manifest;
    const response = await fetch(new URL('manifest.json', BASE), { cache: 'no-cache' });
    if (!response.ok) throw new Error('托管清单读取失败（HTTP ' + response.status + '）');
    manifest = await response.json();
    return manifest;
  }

  async function get(id) {
    await boot;
    if (cache.has(id)) return cache.get(id);
    const task = (async () => {
      const data = await loadManifest();
      const entry = data.games?.[id];
      if (!entry) throw new Error('没有这个游戏的托管包。');
      const response = await fetch(
        new URL(entry.file + '?v=' + encodeURIComponent(data.builtAt), BASE),
      );
      if (!response.ok) throw new Error('托管包下载失败（HTTP ' + response.status + '）');
      if (typeof DecompressionStream !== 'function') {
        throw new Error('当前浏览器不支持解压，请升级浏览器。');
      }
      const bytes = await response.arrayBuffer();
      const text = await new Response(
        new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),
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

  const boot = loadManifest().catch(() => {});

  window.HOSTED_CORPUS = {
    ready: () => boot,
    isUnlocked: () => true,
    get,
    manifest: () => manifest,
    unlock: async () => true,
    lock: () => {},
    open: () => {},
  };
})();
