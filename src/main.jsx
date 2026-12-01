import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { applySettings, loadSettings } from './lib/storage.js';
import { registerServiceWorker } from './lib/swUpdate.js';

applySettings(loadSettings());
registerServiceWorker(); // 배포 빌드에서만 등록됩니다(오프라인 저장·새 버전 안내)

// 브라우저가 저장 공간이 부족할 때 기록을 임의로 지우지 않도록 요청 (지원하지 않으면 무시)
try {
  navigator.storage?.persist?.();
} catch {
  /* 무시 */
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
