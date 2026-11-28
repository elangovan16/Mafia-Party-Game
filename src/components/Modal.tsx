import { useUI } from '@/context/UIContext';

export function Modal() {
  const { modal, closeModal } = useUI();
  if (!modal) return null;

  return (
    <div
      id="modal-overlay"
      className="modal-overlay"
      style={{ display: 'flex' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div className="modal-box">
        <div id="modal-header" className="modal-header">
          {modal.header}
        </div>
        <div id="modal-body" className="modal-body">
          {modal.body}
        </div>
        <div id="modal-footer" className="modal-footer">
          {(modal.buttons ?? []).map((btn, idx) => (
            <button
              key={idx}
              className={`btn ${btn.className || 'btn-ghost'}`}
              onClick={() => {
                closeModal();
                btn.action?.();
              }}
            >
              {btn.text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
