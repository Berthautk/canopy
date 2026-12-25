import { render, options } from 'preact';
import '@fontsource/poppins/latin-600.css'; import '@fontsource/poppins/latin-700.css';
import '@fontsource/roboto/latin-400.css'; import '@fontsource/roboto/latin-700.css';
import './style.css';
import { App } from './App.jsx';
import { demarrer, appliquer } from './donnees.js';

// Jamais de « ? », « : » ou « » » seul au début d'une ligne : l'espace d'avant devient insécable dans tous les textes.
const colle = (x) => (typeof x === 'string' ? x.replace(/« /g, '«\u00a0').replace(/ ([»:;!?])/g, '\u00a0$1') : Array.isArray(x) ? x.map(colle) : x);
const avant = options.vnode;
options.vnode = (v) => { if (typeof v.type === 'string' && v.type !== 'textarea' && v.props?.children !== undefined) v.props.children = colle(v.props.children); avant?.(v); };

appliquer(); matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => appliquer());
demarrer().then(() => render(<App />, document.getElementById('app')));
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
