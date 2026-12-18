import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, MessageSquare, Send, User } from 'lucide-react';
import { Button } from '@/components/Button';
import { toast } from '@/components/ToastNotification';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    // Store the message locally as a draft; no mail service is configured.
    await new Promise((r) => setTimeout(r, 400));
    const existing = JSON.parse(localStorage.getItem('zorvex_contact_messages') || '[]');
    existing.push({ ...form, at: new Date().toISOString() });
    localStorage.setItem('zorvex_contact_messages', JSON.stringify(existing));
    setSending(false);
    setSent(true);
    toast('info', 'Message saved locally — no mail service is configured in development mode.');
  };

  return (
    <div className="pt-24">
      <section className="mx-auto max-w-2xl px-4 sm:px-6 py-16">
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="section-heading text-center">
          Contact
        </motion.h1>
        <p className="mt-4 text-center text-slate-400">
          Questions about hosting, quotas or deployments? Send us a message.
        </p>

        {sent ? (
          <div className="glass-card neon-border mt-12 p-8 text-center">
            <MessageSquare className="mx-auto h-10 w-10 text-accent-400" />
            <h2 className="mt-4 text-xl font-semibold text-white">Message captured</h2>
            <p className="mt-2 text-sm text-slate-400">
              Development mode: no email service is configured, so your message was saved locally in
              this browser. Connect an email provider to deliver contact requests for real.
            </p>
            <Button className="mt-6" variant="secondary" onClick={() => setSent(false)}>
              Write another
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="glass-card mt-12 space-y-5 p-8">
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-sm text-slate-300">
                <User className="h-4 w-4 text-slate-500" /> Name
              </label>
              <input
                required
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-sm text-slate-300">
                <Mail className="h-4 w-4 text-slate-500" /> Email
              </label>
              <input
                required
                type="email"
                className="input-field"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-sm text-slate-300">
                <MessageSquare className="h-4 w-4 text-slate-500" /> Message
              </label>
              <textarea
                required
                rows={5}
                className="input-field resize-y"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="How can we help?"
              />
            </div>
            <Button type="submit" loading={sending} className="w-full">
              <Send className="h-4 w-4" /> Send message
            </Button>
          </form>
        )}
      </section>
    </div>
  );
}
