import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Hotel, ShieldCheck, User, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [portal, setPortal] = useState('owner'); // 'owner' | 'customer'
  const [mode, setMode] = useState('login'); // 'login' | 'register' (customer only)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('owner@grandstay.com');
  const [password, setPassword] = useState('owner123');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function switchPortal(nextPortal) {
    setPortal(nextPortal);
    setMode('login');
    setError('');
    if (nextPortal === 'owner') {
      setEmail('owner@grandstay.com');
      setPassword('owner123');
    } else {
      setEmail('customer@grandstay.com');
      setPassword('customer123');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let user;
      if (portal === 'customer' && mode === 'register') {
        user = await register(name.trim(), email.trim(), password);
      } else {
        user = await login(email.trim(), password);
        if (portal === 'owner' && user.role !== 'owner') {
          throw new Error('This account is a Customer account. Please use the Customer Login tab.');
        }
        if (portal === 'customer' && user.role !== 'customer') {
          throw new Error('This account is an Owner account. Please use the Owner Login tab.');
        }
      }
      navigate(user.role === 'owner' ? '/' : '/customer', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-icon">
            <Hotel size={24} />
          </div>
          <div>
            <h1 className="login-title">GrandStay</h1>
            <p className="login-subtitle">Hotel Reservation System</p>
          </div>
        </div>

        <div className="portal-switch" role="tablist">
          <button
            type="button"
            className={`portal-tab ${portal === 'owner' ? 'active' : ''}`}
            onClick={() => switchPortal('owner')}
          >
            <ShieldCheck size={16} />
            Owner Login
          </button>
          <button
            type="button"
            className={`portal-tab ${portal === 'customer' ? 'active' : ''}`}
            onClick={() => switchPortal('customer')}
          >
            <User size={16} />
            Customer Login
          </button>
        </div>

        <p className="login-hint">
          {portal === 'owner'
            ? 'Manage hotels, rooms, reservations, check-in/out, billing & occupancy reports.'
            : mode === 'register'
              ? 'Create a customer account to browse rooms, book stays, and download bills.'
              : 'Browse available rooms, book stays, view reservations, and download your bills.'}
        </p>

        {error && (
          <div className="notice-banner error" role="alert">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {portal === 'customer' && mode === 'register' && (
            <div className="form-group mb-14">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                className="form-control"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
              />
            </div>
          )}

          <div className="form-group mb-14">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              className="form-control"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </div>

          <div className="form-group mb-20">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              className="form-control"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
          </div>

          <button type="submit" className="btn-primary login-submit" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={16} className="spin" /> Signing in…
              </>
            ) : portal === 'customer' && mode === 'register' ? (
              'Create Customer Account'
            ) : portal === 'owner' ? (
              'Sign In as Owner'
            ) : (
              'Sign In as Customer'
            )}
          </button>
        </form>

        {portal === 'customer' && (
          <div className="login-toggle">
            {mode === 'login' ? (
              <span>
                New guest?{' '}
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setMode('register');
                    setEmail('');
                    setPassword('');
                    setError('');
                  }}
                >
                  Create an account
                </button>
              </span>
            ) : (
              <span>
                Already registered?{' '}
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setMode('login');
                    setEmail('customer@grandstay.com');
                    setPassword('customer123');
                    setError('');
                  }}
                >
                  Sign in instead
                </button>
              </span>
            )}
          </div>
        )}

        <div className="demo-creds">
          <div className="demo-creds-title">Demo Credentials</div>
          <div>
            <strong>Owner:</strong> <code>owner@grandstay.com</code> / <code>owner123</code>
          </div>
          <div>
            <strong>Customer:</strong> <code>customer@grandstay.com</code> / <code>customer123</code>
          </div>
        </div>
      </div>
    </div>
  );
}
