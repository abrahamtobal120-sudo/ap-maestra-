import { useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Icon from '../components/Icon';

export default function Login() {
  const { login, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(email.trim(), password);
      const to = location.state?.from?.pathname || '/';
      navigate(to, { replace: true });
    } catch (err) {
      toast.error(err.offline ? 'Sin conexión con el servidor' : err.message || 'No se pudo iniciar sesión');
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
            Tu plataforma privada. Todas tus mini apps internas en un solo lugar, sin instalar nada extra.
          </p>
          <div className="login-feats">
            {['Catálogo privado de apps', 'Permisos por usuario', 'Sin actualizar para ver apps nuevas'].map((f) => (
              <div key={f} className="login-feat"><Icon name="check" size={16} /> {f}</div>
            ))}
          </div>
        </div>
      </div>

      <div className="login-form-side">
        <form className="login-card" onSubmit={submit}>
          <div className="login-logo-sm">
            <img src="/icon.svg" alt="" style={{ width: 44, height: 44, borderRadius: 13 }} />
          </div>
          <h2 style={{ fontSize: 24 }}>Iniciar sesión</h2>
          <p className="muted" style={{ marginBottom: 22 }}>Accede con tu cuenta autorizada.</p>

          <div className="field">
            <label>Correo electrónico</label>
            <input className="input" type="email" autoComplete="username" placeholder="tu@empresa.com"
              value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          </div>
          <div className="field">
            <label>Contraseña</label>
            <div style={{ position: 'relative' }}>
              <input className="input" type={show ? 'text' : 'password'} autoComplete="current-password"
                placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required
                style={{ paddingRight: 44 }} />
              <button type="button" onClick={() => setShow((s) => !s)}
                style={{ position: 'absolute', right: 8, top: 8, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)', padding: 4 }}>
                <Icon name={show ? 'sun' : 'moon'} size={18} />
              </button>
            </div>
          </div>

          <button className="btn btn-accent btn-lg btn-block" type="submit" disabled={busy} style={{ marginTop: 8 }}>
            {busy ? <span className="spinner" style={{ width: 18, height: 18, borderColor: 'rgba(255,255,255,.4)', borderTopColor: '#fff' }} /> : <>Entrar <Icon name="chevron" size={16} /></>}
          </button>

          <div className="login-demo">
            <strong>Demo:</strong> admin@zentrix.local · Zentrix2026!
          </div>
        </form>
        <p className="faint" style={{ textAlign: 'center', marginTop: 20, fontSize: 12 }}>
          🔒 Acceso privado · Zentrix App Hub v1.0
        </p>
      </div>

      <style>{`
        .login-wrap { display: grid; grid-template-columns: 1.1fr 1fr; min-height: 100vh; }
        .login-brand { background: radial-gradient(120% 120% at 0% 0%, #13315C 0%, #0A1F44 55%, #070F1F 100%);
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
