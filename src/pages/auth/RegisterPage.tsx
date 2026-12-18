import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '@/lib/db';
import { Button } from '@/components/Button';
import { toast } from '@/components/ToastNotification';
import AuthLayout from './AuthLayout';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [needsConfirm, setNeedsConfirm] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const { data, error: err } = await db.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }
    if (data.session) {
      toast('success', 'Account created.');
      navigate('/dashboard');
    } else {
      setNeedsConfirm(true);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start hosting your Python and Node.js applications."
    >
      {needsConfirm ? (
        <div className="space-y-5 text-center">
          <p className="rounded-lg border border-accent-500/30 bg-accent-500/10 px-4 py-3 text-sm text-accent-300">
            Check your inbox — a confirmation link was sent to <strong>{email}</strong>. Confirm your
            email, then sign in.
          </p>
          <Link to="/login" className="btn-primary w-full">
            Go to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          {error && (
            <p className="rounded-lg border border-error/30 bg-error/10 px-4 py-2.5 text-sm text-error">
              {error}
            </p>
          )}
          <div>
            <label className="mb-1.5 block text-sm text-slate-300">Full name</label>
            <input
              required
              className="input-field"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ada Lovelace"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-slate-300">Email</label>
            <input
              required
              type="email"
              autoComplete="email"
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-slate-300">Password</label>
            <input
              required
              type="password"
              minLength={8}
              autoComplete="new-password"
              className="input-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
          </div>
          <Button type="submit" loading={loading} className="w-full">
            Create account
          </Button>
          <p className="text-center text-sm text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="text-accent-400 hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
