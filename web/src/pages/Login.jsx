import { useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';

export default function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to="/" replace />;

  const endsZentrix = username.trim().toLowerCase().endsWith('.zentrix');
  const looksLikeEmail = username.includes('@');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const u = username.trim().toLowerCase();
    if (looksLikeEmail) return setError('No se permiten correos electrónicos. Usa tu usuario .zentrix.');
    if (!u.endsWith('.zentrix')) return setError('El usuario debe terminar en .zentrix (ej: abraham.zentrix).');
    if (!pin) return setError('Ingresa tu PIN.');

    setBusy(true);
    try {
      await login(u, pin);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setError(err.offline ? 'Sin conexión con el servidor.' : err.message || 'No se pudo iniciar sesión.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-brand">
        <div className="login-brand-inner">
          <img src="/icon.svg" alt="Zentrix" style={{ width: 64, height: 64, borderRadius: 18 }} />
          <h1 className="title-xl" style={{ color: '#fff', marginTop: 28 }}>Zentrix App Hub</h1>
          <p style={{ color: '#9DB0D4', marginTop: 12, fontSize: 16, lineHeight: 1.6, maxWidth: 380 }}>
            Acceso privado. Tus mini apps internas en un solo lugar, sin instalar nada extra.
          </p>
          <div className="login-feats">
            {['Acceso por usuario .zentrix', 'Sin correos · sin registro público', 'Permisos por app y por rol'].map((f) => (
              <div key={f} className="login-feat"><Icon name="check" size={16} /> {f}</div>
            ))}
          </div>
        </div>
      </div>

      <div className="login-form-side">
        <form className="login-card" onSubmit={submit} noValidate>
          <div className="login-logo-sm"><img src="/icon.svg" alt="" style={{ width: 44, height: 44, borderRadius: 13 }} /></div>
          <h2 style={{ fontSize: 24 }}>Iniciar sesión</h2>
          <p className="muted" style={{ marginBottom: 22 }}>Acceso privado de Zentrix App Hub.</p>

          {error && <div className="login-error"><Icon name="shield" size={16} /> {error}</div>}

          <div className="field">
            <label>Usuario</label>
            <input
              className="input" type="text" autoCapitalize="none" autoCorrect="off" spellCheck="false"
              placeholder="abraham.zentrix" value={username}
              onChange={(e) => { setUsername(e.target.value); setError(''); }} required autoFocus
            />
            {username && !endsZentrix && !looksLikeEmail && (
              <div className="hint" style={{ color: '#d9890a' }}>Debe terminar en <strong>.zentrix</strong></div>
            )}
            {looksLikeEmail && <div className="hint" style={{ color: '#E03E3E' }}>No se permiten correos electrónicos.</div>}
          </div>

          <div className="field">
            <label>PIN</label>
            <div style={{ position: 'relative' }}>
              <input
                className="input" type={show ? 'text' : 'password'} autoComplete="off"
                placeholder="••••••••" value={pin}
                onChange={(e) => { setPin(e.target.value); setError(''); }} required
                style={{ paddingRight: 44 }}
              />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar PIN' : 'Mostrar PIN'}
                style={{ position: 'absolute', right: 8, top: 8, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)', padding: 4 }}>
                <Icon name={show ? 'sun' : 'moon'} size={18} />
              </button>
            </div>
          </div>

          <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy} style={{ marginTop: 8 }}>
            {busy ? <span className="spinner" style={{ width: 18, height: 18, borderColor: 'rgba(255,255,255,.4)', borderTopColor: '#fff' }} /> : <>Entrar <Icon name="chevron" size={16} /></>}
          </button>

          <div className="login-demo"><strong>Demo:</strong> abraham.zentrix · abraham1234567</div>
        </form>
        <p className="faint" style={{ textAlign: 'center', marginTop: 20, fontSize: 12 }}>🔒 Acceso privado · sin registro público · Zentrix v1.0</p>
      </div>

      <style>{`
        .login-wrap { display: grid; grid-template-columns: 1.1fr 1fr; min-height: 100vh; }
        .login-brand { background: radial-gradient(120% 120% at 0% 0%, #13315C 0%, #0A1F44 50%, #05080F 100%);
          display: grid; place-items: center; padding: 40px; position: relative; overflow: hidden; }
        .login-brand::after { content:''; position:absolute; width:420px; height:420px; border-radius:50%;
          background: radial-gradient(circle, rgba(30,91,255,.35), transparent 70%); bottom:-120px; right:-80px; }
        .login-brand-inner { position: relative; z-index: 1; max-width: 420px; }
        .login-feats { margin-top: 34px; display: flex; flex-direction: column; gap: 14px; }
        .login-feat { display: flex; align-items: center; gap: 10px; color: #C7D2E8; font-size: 14px; font-weight: 500; }
        .login-feat svg { color: #4F7DFF; }
        .login-form-side { display: grid; place-items: center; align-content: center; padding: 40px 24px; background: var(--bg); }
        .login-card { width: min(400px, 100%); background: var(--surface); border: 1px solid var(--border);
          border-radius: var(--radius-lg); padding: 36px; box-shadow: var(--shadow); }
        .login-logo-sm { display: none; margin-bottom: 18px; }
        .login-error { background: rgba(224,62,62,.1); color: #E03E3E; border: 1px solid rgba(224,62,62,.25);
          padding: 11px 14px; border-radius: 12px; font-size: 13px; font-weight: 500; margin-bottom: 18px;
          display: flex; align-items: center; gap: 8px; line-height: 1.4; }
        .login-demo { margin-top: 18px; text-align: center; font-size: 12px; color: var(--text-faint);
          background: var(--surface-2); padding: 10px; border-radius: 10px; }
        @media (max-width: 820px) {
          .login-wrap { grid-template-columns: 1fr; }
          .login-brand { display: none; }
          .login-logo-sm { display: block; }
        }
      `}</style>
    </div>
  );
}
