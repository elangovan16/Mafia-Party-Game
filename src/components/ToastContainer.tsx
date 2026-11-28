import { useUI } from '@/context/UIContext';

export function ToastContainer() {
  const { toasts } = useUI();
  return (
    <div id="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          {t.message}
        </div>
      ))}
    </div>
  );
}
