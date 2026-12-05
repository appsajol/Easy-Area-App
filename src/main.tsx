import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { AuthProvider } from './context/AuthContext';
import { MeasurementProvider } from './context/MeasurementContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <MeasurementProvider>
        <App />
      </MeasurementProvider>
    </AuthProvider>
  </StrictMode>,
);
