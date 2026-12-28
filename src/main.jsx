import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

// StrictMode is intentionally not used: the games drive timed sequences that must not double-run in dev.
createRoot(document.getElementById('root')).render(<App />);
