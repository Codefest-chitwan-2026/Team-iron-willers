import React, { useEffect } from 'react';

const Modal = ({
  open = false,
  onClose = () => {},
  title = '',
  subtitle = '',
  icon = null,
  maxWidth = '440px',
  children,
  footer = null,
  closeOnBackdrop = true,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && closeOnBackdrop) onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose, closeOnBackdrop]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" style={{ zIndex: 3000 }} onClick={() => closeOnBackdrop && onClose()}>
      <div
        className="glass-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth,
          width: '100%',
          margin: '0 auto',
          padding: '28px 24px',
          borderRadius: '22px',
          boxShadow: 'var(--glass-shadow)',
          border: '1px solid var(--glass-border)',
          position: 'relative',
          textAlign: 'center',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
      >
        {(icon || title) && (
          <div style={{ marginBottom: '16px' }}>
            {icon && (
              <div style={{ width: '52px', height: '52px', borderRadius: '50%', margin: '0 auto 12px auto', background: 'var(--glass-inner-bg)', border: '1.5px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {icon}
              </div>
            )}
            {title && <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 6px 0', letterSpacing: '-0.02em' }}>{title}</h3>}
            {subtitle && <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 auto', lineHeight: 1.5, maxWidth: '360px' }}>{subtitle}</p>}
          </div>
        )}

        {children}

        {footer && (
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '20px', flexWrap: 'wrap' }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;