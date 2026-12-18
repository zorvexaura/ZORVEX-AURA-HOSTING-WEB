import { useState } from 'react';
import { KeyRound, Save, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/Button';
import { toast } from '@/components/ToastNotification';
import { db } from '@/lib/db';
import { useAuth } from '@/context/AuthContext';
import { formatBytes, formatDate } from '@/lib/format';

export default function SettingsPage() {
  const { profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [saving, setSaving] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  const saveProfile = async () => {
    setSaving(true);
    const { error } = await db
      .from('users')
      .update({ full_name: fullName.trim() })
      .eq('id', profile!.id);
    setSaving(false);
    if (error) toast('error', error.message);
    else {
      toast('success', 'Profile updated.');
      refreshProfile();
    }
  };

  const changePassword = async () => {
    if (newPassword.length < 8) {
      toast('error', 'Password must be at least 8 characters.');
      return;
    }
    setSaving(true);
    const { error } = await db.auth.updateUser({ password: newPassword });
    setSaving(false);
    if (error) toast('error', error.message);
    else {
      toast('success', 'Password changed.');
      setNewPassword('');
    }
  };

  if (!profile) return null;

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Account Settings</h1>
        <p className="text-sm text-slate-400">Manage your profile and security.</p>
      </div>

      <div className="glass-card p-6 space-y-5">
        <h2 className="flex items-center gap-2 font-semibold text-white">
          <ShieldCheck className="h-4 w-4 text-accent-400" /> Profile
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm text-slate-300">Email</label>
            <input className="input-field" value={profile.email} disabled />
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-slate-300">Full name</label>
            <input className="input-field" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-slate-300">Member since</label>
            <input className="input-field" value={formatDate(profile.created_at)} disabled />
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-slate-300">Plan limits</label>
            <input
              className="input-field"
              value={`${formatBytes(Number(profile.storage_quota_bytes))} · ${profile.max_projects} projects`}
              disabled
            />
          </div>
        </div>
        <Button onClick={saveProfile} loading={saving}>
          <Save className="h-4 w-4" /> Save profile
        </Button>
      </div>

      <div className="glass-card p-6 space-y-5">
        <h2 className="flex items-center gap-2 font-semibold text-white">
          <KeyRound className="h-4 w-4 text-accent-400" /> Change password
        </h2>
        <div>
          <label className="mb-1.5 block text-sm text-slate-300">New password</label>
          <input
            type="password"
            className="input-field"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 8 characters"
          />
        </div>
        <Button onClick={changePassword} loading={saving} variant="secondary">
          Update password
        </Button>
      </div>

      <p className="text-xs text-slate-500">
        Role, ban status and storage accounting are managed server-side and cannot be edited here.
      </p>
    </div>
  );
}
