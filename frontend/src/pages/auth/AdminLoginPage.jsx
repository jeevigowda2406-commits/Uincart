import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ShieldAlert, UserCheck } from 'lucide-react';
import { Button, Input } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { getAuthErrorMessage } from '../../utils/authError';

export function AdminLoginPage() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(identifier, password);
      if (user.role !== 'admin') {
        await logout();
        setError('Access denied: This portal is restricted to authorized warehouse staff.');
        return;
      }
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(getAuthErrorMessage(err, 'Unable to sign in. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-brand-navy flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-card-lg border border-white/15 bg-[#141D42] p-8 shadow-lift text-white space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-accent text-white shadow-sm">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-accent-soft">
            Authorized warehouse staff only
          </span>
          <h1 className="font-display text-2xl font-bold text-white">
            Warehouse Command Login
          </h1>
          <p className="text-xs text-white/70">
            Manage incoming student orders, inventory stock, and counter pickup handovers.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="[&_label]:text-white/90">
            <Input
              id="admin-identifier"
              label="Staff Email or ID"
              leftIcon={UserCheck}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="admin@campus-unicart.edu"
              aria-invalid={Boolean(error)}
              required
            />
          </div>
          <div className="[&_label]:text-white/90">
            <Input
              id="admin-password"
              type="password"
              label="Staff Password"
              leftIcon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              aria-invalid={Boolean(error)}
              required
            />
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-status-red-bg px-3.5 py-2.5 text-xs font-semibold text-status-red">
              {error}
            </div>
          )}

          <Button type="submit" variant="accent" loading={submitting} className="w-full" size="lg">
            Enter Warehouse Portal
          </Button>
        </form>

        {import.meta.env.DEV && import.meta.env.VITE_DEMO_ADMIN_EMAIL && (
          <div className="rounded-xl bg-white/10 p-3 text-xs text-white/90">
            <p className="font-semibold text-brand-accent-soft">Local demo admin credentials</p>
            <p>Email: {import.meta.env.VITE_DEMO_ADMIN_EMAIL}</p>
            <p>USN: {import.meta.env.VITE_DEMO_ADMIN_USN}</p>
            <p>Password: {import.meta.env.VITE_DEMO_ADMIN_PASSWORD}</p>
          </div>
        )}

        <div className="border-t border-white/10 pt-4 text-center text-xs text-white/70">
          Student looking to shop?{' '}
          <Link to="/login" className="font-semibold text-brand-accent-soft hover:underline">
            Student Login
          </Link>
        </div>
      </div>
    </div>
  );
}
