import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BadgeCheck, Lock, Mail, Phone, User } from 'lucide-react';
import { Badge, Button, Card, Input } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { getAuthErrorMessage } from '../../utils/authError';

export function StudentRegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    usn: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const passwordStrength =
    form.password.length >= 10 && /[A-Z]/.test(form.password) && /\d/.test(form.password)
      ? { label: 'Strong', color: 'text-status-green' }
      : form.password.length >= 6
        ? { label: 'Fair', color: 'text-status-amber' }
        : { label: 'Weak (min 6 chars)', color: 'text-status-red' };

  const handleChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        name: form.name,
        usn: form.usn,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      navigate('/student', { replace: true });
    } catch (err) {
      setError(getAuthErrorMessage(err, 'Registration failed. Please check your inputs.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:py-14">
      <Card padding="lg" className="space-y-6">
        <div className="text-center space-y-2">
          <Badge tone="lavender">Campus Student Registration</Badge>
          <h1 className="font-display text-2xl font-bold text-brand-navy">
            Create your UniCart Account
          </h1>
          <p className="text-sm text-ink-muted">
            Exclusive to enrolled students. Orders are collected at the College Store Counter.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="reg-name"
              label="Full Name"
              leftIcon={User}
              value={form.name}
              onChange={handleChange('name')}
              placeholder="Ananya Sharma"
              required
            />
            <Input
              id="reg-usn"
              label="University Seat Number (USN)"
              leftIcon={BadgeCheck}
              value={form.usn}
              onChange={handleChange('usn')}
              placeholder="1MS22CS042"
              className="uppercase font-mono"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="reg-email"
              type="email"
              label="College Email"
              leftIcon={Mail}
              value={form.email}
              onChange={handleChange('email')}
              placeholder="ananya@campus.edu"
              required
            />
            <Input
              id="reg-phone"
              type="tel"
              label="Phone Number"
              leftIcon={Phone}
              value={form.phone}
              onChange={handleChange('phone')}
              placeholder="9876543210"
            />
          </div>

          <div className="space-y-1">
            <Input
              id="reg-password"
              type="password"
              label="Password"
              leftIcon={Lock}
              value={form.password}
              onChange={handleChange('password')}
              placeholder="Minimum 6 characters"
              aria-invalid={Boolean(error)}
              required
            />
            {form.password.length > 0 && (
              <p className={`text-xs font-semibold ${passwordStrength.color}`}>
                Password strength: {passwordStrength.label}
              </p>
            )}
          </div>

          <Input
            id="reg-confirm"
            type="password"
            label="Confirm Password"
            leftIcon={Lock}
            value={form.confirmPassword}
            onChange={handleChange('confirmPassword')}
            placeholder="Re-enter password"
            aria-invalid={Boolean(error)}
            required
          />

          {error && (
            <div role="alert" className="rounded-xl bg-status-red-bg px-3.5 py-2.5 text-xs font-semibold text-status-red">
              {error}
            </div>
          )}

          <Button type="submit" loading={submitting} className="w-full" size="lg">
            Create Student Account
          </Button>
        </form>

        <p className="border-t border-surface-border pt-4 text-center text-xs text-ink-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-accent hover:underline">
            Sign in with USN
          </Link>
        </p>
      </Card>
    </div>
  );
}
