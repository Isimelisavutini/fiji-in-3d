import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { SuvaCityScene } from './components/SuvaCityScene';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SuvaCityScene />
  </StrictMode>
);
