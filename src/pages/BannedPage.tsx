import { Link } from 'react-router-dom';
import { ShieldX } from 'lucide-react';
import { db } from '@/lib/db';
import { Button } from '@/components/Button';

export default function BannedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass-card max-w-md p-10 text-center border-error/40">
        <ShieldX className="mx-auto h-12 w-12 text-error" />
        <h1 className="mt-5 text-2xl font-bold text-white">Account suspended</h1>
        <p className="mt-3 text-sm text-slate-400">
          This account has been banned by a platform administrator. All hosting operations are
          blocked. If you believe this is a mistake, contact support.
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <Link to="/contact" className="btn-secondary">
            Contact support
          </Link>
          <Button variant="danger" onClick={() => db.auth.signOut()}>
            Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}
