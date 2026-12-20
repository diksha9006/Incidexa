import { useState } from 'react';
import Modal from '../Modal.jsx';
import { ErrorBox } from '../States.jsx';
import { parseError } from '../../services/api.js';

// "Are you sure?" dialog for destructive actions.
//   onConfirm: async function. The dialog stays open (and shows the error) if it throws.
export default function ConfirmDialog({ title, message, confirmLabel = 'Delete', onConfirm, onCancel }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const handleConfirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(parseError(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={busy ? () => {} : onCancel} narrow>
      <ErrorBox error={error} />
      <p style={{ color: 'var(--text-2)' }}>{message}</p>
      <div className="form-actions" style={{ marginTop: 20 }}>
        <button className="btn btn-ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button className="btn btn-danger" onClick={handleConfirm} disabled={busy} autoFocus>
          {busy ? 'Working...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
