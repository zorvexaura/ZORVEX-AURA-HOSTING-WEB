import { FileArchive, Globe, KeyRound, Server, Terminal, Upload } from 'lucide-react';

const sections = [
  {
    icon: KeyRound,
    title: 'Authentication',
    body: 'Create an account with email and password. Sessions persist across reloads. Your profile (role, ban status, quotas) lives server-side and is checked on every protected operation — it can never be edited from the client.',
  },
  {
    icon: Upload,
    title: 'Uploading a project',
    body: 'From "Upload Project", drag and drop (or browse for) a ZIP archive up to 100 MB. The archive is validated for path traversal, unsafe file types and size before it is stored privately. Upload history keeps track of every attempt, with retry for failures.',
  },
  {
    icon: Globe,
    title: 'Runtime detection',
    body: 'Python projects are detected from requirements.txt or pyproject.toml; Node.js projects from package.json or package-lock.json. You can also pick the runtime explicitly when creating a project.',
  },
  {
    icon: Server,
    title: 'Deployments',
    body: 'Deploying sends your uploaded archive through the build pipeline: validation, an isolated container build, and a push to the private registry. The provider service and deployment IDs are stored so status can be polled truthfully. When the hosting provider is not configured, deployments are clearly marked unavailable — never faked.',
  },
  {
    icon: Terminal,
    title: 'Logs',
    body: 'The Live Console shows timestamped INFO / WARN / ERROR entries with search, auto-scroll, pause and download. Secrets appearing in log lines (API keys, passwords, tokens) are masked automatically before display.',
  },
  {
    icon: FileArchive,
    title: 'File manager',
    body: 'Each project has a private file area. You can list, search, inspect, download and delete files. Every operation verifies that you own the project — no one else can see your files.',
  },
];

export default function DocsPage() {
  return (
    <div className="pt-24">
      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-16">
        <h1 className="section-heading text-center">Documentation</h1>
        <p className="mx-auto mt-4 max-w-2xl text-center text-slate-400">
          Everything you need to deploy your first application on ZORVEX HOST.
        </p>

        <div className="mt-12 space-y-6">
          {sections.map(({ icon: Icon, title, body }) => (
            <div key={title} className="glass-card p-7">
              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-accent-500/20 bg-accent-500/10 p-2.5">
                  <Icon className="h-5 w-5 text-accent-400" />
                </div>
                <h2 className="text-lg font-semibold text-white">{title}</h2>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">{body}</p>
            </div>
          ))}
        </div>

        <div className="glass-card neon-border mt-10 p-7">
          <h2 className="text-lg font-semibold text-white">Quick start</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-slate-300">
            <li>Register an account and confirm your email.</li>
            <li>Create a project and choose Python or Node.js.</li>
            <li>Upload your project as a ZIP archive.</li>
            <li>Deploy and watch the build in the Live Console.</li>
            <li>Start, stop or restart the deployment any time.</li>
          </ol>
        </div>
      </section>
    </div>
  );
}
