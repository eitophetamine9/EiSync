import { initBotId } from 'botid/client/core';

initBotId({
  protect: [
    { path: '/api/ai/*', method: 'POST' },
    { path: '/api/import/*', method: 'POST' },
    { path: '/api/playlist/import-text', method: 'POST' },
    { path: '/api/mixtapes', method: 'POST' },
    { path: '/api/youtube/prefetch', method: 'POST' },
  ],
});
