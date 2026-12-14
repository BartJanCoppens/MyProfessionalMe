import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App';
import { INSTANCE } from './instance';
import { applyBrand } from './brand';

document.title = INSTANCE.appName;
applyBrand(INSTANCE.brand, INSTANCE.font, document.documentElement, INSTANCE.radius);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
