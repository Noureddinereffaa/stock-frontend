import { useState } from 'react';

export default function Login({ onLogin, isLoading }: { onLogin: (creds: { username: string; password: string }) => Promise<boolean>, isLoading: boolean }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async () => {
    setError('');
    if (!username.trim() || !password.trim()) {
      setError('يرجى إدخال اسم المستخدم وكلمة المرور');
      return;
    }
    const success = await onLogin({ username: username.trim(), password });
    if (!success) {
      setError('بيانات الدخول غير صحيحة أو الحساب موقوف');
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div style={{ fontSize: '52px', marginBottom: '8px' }}>🎨</div>
        <h2>نظام إدارة المخزون</h2>
        <p>ورشة الطباعة (Sérigraphie)</p>

        {error && (
          <div className="form-error" style={{ marginBottom: '12px' }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={e => { e.preventDefault(); handleSubmit(); }}>
          <input
            type="text"
            placeholder="اسم المستخدم"
            className="input-field"
            value={username}
            onChange={e => setUsername(e.target.value)}
            style={{ marginBottom: '10px' }}
          />
          <div style={{ position: 'relative', marginBottom: '16px' }}>
            <input
              type={showPass ? 'text' : 'password'}
              placeholder="كلمة المرور"
              className="input-field"
              value={password}
              onChange={e => setPassword(e.target.value)}
              style={{ paddingLeft: '46px' }}
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px' }}
            >
              {showPass ? '🙈' : '👁️'}
            </button>
          </div>
          <button type="submit" className="btn" disabled={isLoading}>
            {isLoading ? 'جاري التحقق...' : 'دخول →'}
          </button>
        </form>

        <p style={{ marginTop: '20px', fontSize: '12px', color: 'var(--text-muted)' }}>
          حساب المدير: admin / admin
        </p>
      </div>
    </div>
  );
}
