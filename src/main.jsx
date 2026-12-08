// Application Entry Point
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Styles
import './styles/index.css';
import './styles/components.css';
import './styles/auth.css';
import './styles/dashboard.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
