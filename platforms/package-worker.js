import { buildArchive } from './personalize.js';

self.onmessage = async ({ data }) => {
  try {
    self.postMessage({ file: await buildArchive(data) });
  } catch (error) {
    self.postMessage({ error: error.message || '未能生成方案包。' });
  }
};
