import React from 'react';
import { Trash2 } from 'lucide-react';
import Modal from './Modal';
import LottieSticker from './LottieSticker';
import duckDeleteAnimation from '../lottie/duckdelete.json';

const ConfirmDeleteModal = ({
  open = false,
  title = 'Confirm Delete',
  message = '',
  confirmLabel = 'Delete',
  onConfirm = () => {},
  onClose = () => {},
  loading = false,
}) => {
  return (
    <Modal open={open} onClose={onClose} maxWidth="400px" closeOnBackdrop={!loading}>
      <div style={{ width: '110px', height: '110px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px auto' }}>
        <LottieSticker data={duckDeleteAnimation} style={{ width: '110px', height: '110px' }} />
      </div>
      <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>{title}</h3>
      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 auto 20px auto', lineHeight: 1.5, maxWidth: '340px' }}>{message}</p>
      <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <button onClick={onClose} disabled={loading} className="btn-outline" style={{ padding: '10px 18px', fontSize: '0.85rem' }}>
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={loading}
          className="btn-primary"
          style={{ padding: '10px 18px', fontSize: '0.85rem', background: 'linear-gradient(135deg, #ef4444, #dc2626)', border: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <Trash2 size={15} /> {confirmLabel}
        </button>
      </div>
    </Modal>
  );
};

export default ConfirmDeleteModal;