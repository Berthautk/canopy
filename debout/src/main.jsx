import { render } from 'preact';
import '@fontsource/poppins/latin-600.css'; import '@fontsource/poppins/latin-700.css';
import '@fontsource/roboto/latin-400.css'; import '@fontsource/roboto/latin-700.css';
import './style.css';
import { App } from './App.jsx';
import { demarrer, appliquer } from './donnees.js';

appliquer(); matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => appliquer());
demarrer().then(() => render(<App />, document.getElementById('app')));
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
