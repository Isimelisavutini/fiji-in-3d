import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SuvaCityScene } from './components/SuvaCityScene';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SuvaCityScene />
  </StrictMode>
);
