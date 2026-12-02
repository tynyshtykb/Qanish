import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Self-hosted variable fonts (no external font CDN needed in the hall).
// Both include the Kazakh letters Ә Ғ Қ Ң Ө Ұ Ү Һ І (verified glyph-by-glyph, see README).
import '@fontsource-variable/noto-serif';
import '@fontsource-variable/inter';
import './styles/tokens.css';
import './styles/global.css';
import './lib/i18n';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
