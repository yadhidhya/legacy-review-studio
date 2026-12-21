import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './workspace.css';
import './studio-theme.css';
import './appearance.css';

createRoot(document.getElementById('root')!).render(<App />);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // Retire the old offline worker without clearing account or review data.
  void navigator.serviceWorker.getRegistration('/').then(async registration => {
    const worker = registration?.active ?? registration?.waiting ?? registration?.installing;
    if (worker && new URL(worker.scriptURL).pathname === '/service-worker.js') {
      await registration?.unregister();
      await caches.delete('legacy-review-studio-offline-v1');
    }
  }).catch(() => {});
}
