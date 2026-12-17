import { createRoot } from 'react-dom/client';

export function mount(element) {
  createRoot(document.getElementById('root')).render(element);
}
