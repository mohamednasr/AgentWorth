// Entry point for the standalone site. Stanford loads app/App.tsx directly.
import {createRoot} from 'react-dom/client';
import App from '../app/App';

createRoot(document.getElementById('root')!).render(<App />);
