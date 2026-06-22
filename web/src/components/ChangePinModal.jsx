import { useState } from 'react';
import { Modal, Field } from './ui';
import Icon from './Icon';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ChangePinModal({ onClose, recommended }) {
  const { changePin } = useAuth();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (next.length < 6) return toast.error('El nuevo PIN debe tener al menos 6 caracteres');
    if (next !== confirm) return toast.error('Los PIN no coinciden');
    setBusy(true);
    try {
      await changePin(current, next);
      toast.success('PIN actualizado');
      onClose();
    } catch (e) { toast.error(e.message || 'No se pudo cambiar el PIN'); }
    finally { setBusy(false); }
  };

  return (
    <Modal
      title="Cambiar PIN"
      onClose={onClose}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>{recommended ? 'Más tarde' : 'Cancelar'}</button>
        <button className="btn btn-accent" onClick={save} disabled={busy}>{busy ? 'Guardando...' : 'Actualizar PIN'}</button>
      </>}
    >
      {recommended && (
        <div style={{ background: 'rgba(240,152,25,.12)', color: '#d9890a', border: '1px solid rgba(240,152,25,.25)',
          padding: '12px 14px', borderRadius: 12, fontSize: 13.5, marginBottom: 18, display: 'flex', gap: 10, lineHeight: 1.5 }}>
          <Icon name="shield" size={18} />
          <span>Por seguridad, te recomendamos cambiar el <strong>PIN inicial</strong> por uno propio.</span>
        </div>
      )}
      <Field label="PIN actual"><input className="input" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoFocus /></Field>
      <Field label="Nuevo PIN" hint="Mínimo 6 caracteres"><input className="input" type="password" value={next} onChange={(e) => setNext(e.target.value)} /></Field>
      <Field label="Confirmar nuevo PIN"><input className="input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
    </Modal>
  );
}
