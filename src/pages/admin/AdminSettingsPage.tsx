import { useCallback, useEffect, useState } from 'react';
import { Save, Settings as SettingsIcon } from 'lucide-react';
import { Button } from '@/components/Button';
import { LoadingSkeleton } from '@/components/Feedback';
import { toast } from '@/components/ToastNotification';
import { db } from '@/lib/db';
import { formatBytes } from '@/lib/format';
import type { PlatformSettings as PlatformSettingsRow } from '@/lib/types';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<PlatformSettingsRow | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await db.from('platform_settings').select('*').eq('id', 1).maybeSingle();
    setSettings(data as PlatformSettingsRow | null);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!settings) return;
    setSaving(true);
    const { error } = await db
      .from('platform_settings')
      .update({
        registration_enabled: settings.registration_enabled,
        maintenance_mode: settings.maintenance_mode,
        announcement: settings.announcement,
        default_storage_quota_bytes: Number(settings.default_storage_quota_bytes),
        default_max_projects: Number(settings.default_max_projects),
        build_timeout_seconds: Number(settings.build_timeout_seconds),
      })
      .eq('id', 1);
    setSaving(false);
    if (error) toast('error', error.message);
    else toast('success', 'Settings saved.');
  };

  if (!settings) return <LoadingSkeleton rows={3} />;

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Platform Settings</h1>
        <p className="text-sm text-slate-400">Global configuration. Changes apply platform-wide.</p>
      </div>

      <div className="glass-card space-y-5 p-6">
        <h2 className="flex items-center gap-2 font-semibold text-white">
          <SettingsIcon className="h-4 w-4 text-accent-400" /> General
        </h2>

        <label className="flex items-center justify-between">
          <span className="text-sm text-slate-300">Registration enabled</span>
          <input
            type="checkbox"
            className="h-5 w-5 accent-sky-500"
            checked={settings.registration_enabled}
            onChange={(e) => setSettings({ ...settings, registration_enabled: e.target.checked })}
          />
        </label>

        <label className="flex items-center justify-between">
          <span className="text-sm text-slate-300">Maintenance mode</span>
          <input
            type="checkbox"
            className="h-5 w-5 accent-sky-500"
            checked={settings.maintenance_mode}
            onChange={(e) => setSettings({ ...settings, maintenance_mode: e.target.checked })}
          />
        </label>

        <div>
          <label className="mb-1.5 block text-sm text-slate-300">Announcement banner</label>
          <input
            className="input-field"
            value={settings.announcement}
            onChange={(e) => setSettings({ ...settings, announcement: e.target.value })}
            placeholder="Optional message shown to all users"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm text-slate-300">Default storage quota (bytes)</label>
            <input
              type="number"
              className="input-field"
              value={Number(settings.default_storage_quota_bytes)}
              onChange={(e) => setSettings({ ...settings, default_storage_quota_bytes: Number(e.target.value) })}
            />
            <p className="mt-1 text-xs text-slate-500">{formatBytes(Number(settings.default_storage_quota_bytes))}</p>
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-slate-300">Default max projects</label>
            <input
              type="number"
              className="input-field"
              value={Number(settings.default_max_projects)}
              onChange={(e) => setSettings({ ...settings, default_max_projects: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-slate-300">Build timeout (seconds)</label>
            <input
              type="number"
              className="input-field"
              value={Number(settings.build_timeout_seconds)}
              onChange={(e) => setSettings({ ...settings, build_timeout_seconds: Number(e.target.value) })}
            />
          </div>
        </div>

        <Button onClick={save} loading={saving}>
          <Save className="h-4 w-4" /> Save settings
        </Button>
      </div>
    </div>
  );
}
