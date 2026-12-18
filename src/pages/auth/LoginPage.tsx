import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '@/lib/db';
import { Button } from '@/components/Button';
import { toast } from '@/components/ToastNotification';
import AuthLayout from './AuthLayout';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const { error: err } = await db.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }
    toast('success', 'Signed in.');
    navigate('/dashboard');
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your ZORVEX HOST account.">
      <form onSubmit={submit} className="space-y-5">
        {error && (
          <p className="rounded-lg border border-error/30 bg-error/10 px-4 py-2.5 text-sm text-error">
            {error}
          </p>
        )}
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
            autoComplete="current-password"
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-xs text-accent-400 hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" loading={loading} className="w-full">
          Sign in
        </Button>
        <p className="text-center text-sm text-slate-400">
          No account?{' '}
          <Link to="/register" className="text-accent-400 hover:underline">
            Register
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
