import { createRoot } from 'react-dom/client';
import App from './App.js';
import ToTop from './ToTop.js';
import Chat from './Chat.js';
import './styles.css';

// Scroll to the section without adding #name to the address bar.
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;

  const section = document.getElementById(link.getAttribute('href').slice(1));
  if (!section) return;

  e.preventDefault();
  section.scrollIntoView();
});

createRoot(document.getElementById('root')).render(
  <>
    <App />
    <ToTop />
    <Chat />
  </>
);
