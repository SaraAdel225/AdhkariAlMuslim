import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { registerServiceWorker } from './Component/Settings/pwa';

const root = ReactDOM.createRoot(document.getElementById('app'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// يخلّي الموقع يشتغل كتطبيق ومن غير إنترنت
registerServiceWorker();
