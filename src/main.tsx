import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SuvaCityScene } from './components/suva/SuvaCityScene';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SuvaCityScene />
  </StrictMode>
);
