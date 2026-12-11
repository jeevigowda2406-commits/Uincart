import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, Store } from 'lucide-react';
import { Badge, Button, Card, Input } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { getAuthErrorMessage } from '../../utils/authError';

export function StudentLoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/student';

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
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      setError(getAuthErrorMessage(err, 'Unable to sign in. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <Card padding="lg" className="space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-navy text-white shadow-sm">
            <Store className="h-6 w-6" aria-hidden="true" />
          </div>
          <Badge tone="lavender">Student Portal</Badge>
          <h1 className="font-display text-2xl font-bold text-brand-navy">
            Sign in to UniCart
          </h1>
          <p className="text-sm text-ink-muted">
            Use your registered USN or college email to order for counter pickup.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="student-identifier"
            label="Student USN or College Email"
            leftIcon={Mail}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="1MS22CS042 or student@campus.edu"
            aria-invalid={Boolean(error)}
            required
          />
          <Input
            id="student-password"
            type="password"
            label="Password"
            leftIcon={Lock}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            aria-invalid={Boolean(error)}
            required
          />

          {error && (
            <div role="alert" className="rounded-xl bg-status-red-bg px-3.5 py-2.5 text-xs font-semibold text-status-red">
              {error}
            </div>
          )}

          <Button type="submit" loading={submitting} className="w-full" size="lg">
            Sign In
          </Button>
        </form>

        <div className="border-t border-surface-border pt-4 flex flex-col gap-2 text-center text-xs text-ink-muted">
          {import.meta.env.DEV && import.meta.env.VITE_DEMO_STUDENT_EMAIL && (
            <div className="rounded-xl bg-brand-lavender/60 p-3 text-left text-brand-navy">
              <p className="font-semibold">Local demo student</p>
              <p>Email: {import.meta.env.VITE_DEMO_STUDENT_EMAIL}</p>
              <p>USN: {import.meta.env.VITE_DEMO_STUDENT_USN}</p>
              <p>Password: {import.meta.env.VITE_DEMO_STUDENT_PASSWORD}</p>
            </div>
          )}
          <p>
            New to campus store?{' '}
            <Link to="/register" className="font-semibold text-brand-accent hover:underline">
              Create Student Account
            </Link>
          </p>
          <p>
            Warehouse staff?{' '}
            <Link to="/admin/login" className="font-semibold text-brand-navy hover:underline">
              Go to Admin Login
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
}
