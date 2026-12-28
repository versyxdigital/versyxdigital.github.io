import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './styles/global.css';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';

const root = document.getElementById('root');
if (!root) throw new Error('Root element missing');

const tree = (
  <StrictMode>
    <App />
  </StrictMode>
);

// Hydrate build-time prerendered HTML when present; otherwise mount fresh (dev server).
const hasPrerenderedContent = root.firstElementChild !== null;
if (hasPrerenderedContent) {
  hydrateRoot(root, tree);
} else {
  createRoot(root).render(tree);
}
