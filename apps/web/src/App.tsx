import { useEffect, useState } from 'react';
import type React from 'react';
import {
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Bookmark,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  CheckCheck,
  ChevronRight,
  ClipboardList,
  Copy,
  Download,
  Eye,
  FileCheck2,
  FileSearch,
  FileText,
  Filter,
  FolderOpen,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MapPin,
  Menu,
  Minus,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Toaster, toast } from 'sonner';
import { api, getAccessToken, type User } from './lib/api.js';
import { AuthProvider, useAuth } from './auth.js';

const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 15000 } },
});

type Job = {
  _id: string;
  title: string;
  companyName: string;
  description: string;
  responsibilities?: string[];
  qualifications?: string[];
  location: string;
  workMode: string;
  employmentType: string;
  experienceLevel: string;
  salaryMin?: number;
  salaryMax?: number;
  currency?: string;
  benefits?: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  status: string;
  publishedAt?: string;
  deadline?: string;
  recruiterId?: { fullName: string; companyName: string };
};

type Application = {
  _id: string;
  currentStage: string;
  appliedAt: string;
  matchScore: number;
  matchExplanation: string;
  scoreBreakdown: Record<string, unknown>;
  jobId: Job | string;
  candidateId?: {
    _id: string;
    fullName: string;
    headline: string;
    location?: string;
    skills: string[];
  };
  resumeId?: {
    _id?: string;
    originalName: string;
    status: string;
    parsedData?: Record<string, unknown>;
  };
  statusHistory: Array<{
    newStatus: string;
    timestamp: string;
    explanation?: string;
  }>;
};

type ApiList<T> = {
  data: T[];
  pagination?: { page: number; limit: number; total: number; pages: number };
  unreadCount?: number;
};

const useData = <T,>(key: unknown[], path: string, enabled = true) =>
  useQuery({ queryKey: key, queryFn: () => api<T>(path), enabled });

function Busy() {
  return (
    <div className="page-loading">
      <span className="spinner" /> Loading HireAI
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  return <div className="alert alert-error">{message}</div>;
}

function Empty({
  title,
  body,
  action,
  icon: Icon = FolderOpen,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
  icon?: typeof FolderOpen;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon size={18} strokeWidth={1.5} />
      </span>
      <h3>{title}</h3>
      <p>{body}</p>
      {action}
    </div>
  );
}

function MatchMeter({
  score,
  label = 'Match score',
}: {
  score?: number | null;
  label?: string;
}) {
  const safeScore = typeof score === 'number' ? Math.max(0, Math.min(100, score)) : 0;
  return (
    <div className="match-meter">
      <div className="match-meter-head">
        <strong className="large-score">
          {typeof score === 'number' ? score : '—'}
          <small>/100</small>
        </strong>
        <small>{label}</small>
      </div>
      <div className="score-meter-track" aria-hidden="true">
        <div className="score-meter-fill" style={{ width: `${safeScore}%` }} />
      </div>
    </div>
  );
}

function Protected({
  roles,
  children,
}: {
  roles?: User['role'][];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  if (loading) return <Busy />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin/dashboard' : `/${user.role}/dashboard`}
        replace
      />
    );
  }
  return <>{children}</>;
}

function Brand() {
  return (
    <Link className="brand" to="/">
      <span className="brand-mark" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <rect x="1.5" y="2" width="4.5" height="10" rx="1.25" fill="currentColor" />
          <rect x="8" y="2" width="4.5" height="4.5" rx="1.25" fill="#4f7cff" />
          <rect x="8" y="8.5" width="4.5" height="3.5" rx="1" fill="currentColor" fillOpacity="0.4" />
        </svg>
      </span>
      <span>HireAI</span>
    </Link>
  );
}

function PublicHome() {
  const navigate = useNavigate();
  return (
    <main>
      <header className="nav wrap">
        <Brand />
        <nav>
          <a href="#features">Capabilities</a>
          <Link to="/jobs">Find jobs</Link>
          <a href="#recruiters">For recruiters</a>
        </nav>
        <div className="nav-actions">
          <Link className="sign-in" to="/login">
            Sign in
          </Link>
          <Link className="button button-small" to="/register">
            Get started
          </Link>
        </div>
      </header>

      <section className="hero wrap">
        <div className="hero-copy">
          <p className="hero-context">
            <span className="hero-context-dot" aria-hidden="true" />
            Candidate search and applicant tracking
          </p>
          <h1>
            Roles matched to real skills.
            <br />
            Hiring built on evidence
          </h1>
          <p className="hero-subhead">
            Search open roles, parse resumes into structured skill records, and review
            candidates with transparent match breakdowns.
          </p>

          <form
            className="search-box"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const q = String(form.get('q') ?? '').trim();
              const loc = String(form.get('location') ?? '').trim();
              const next = new URLSearchParams();
              if (q) next.set('q', q);
              if (loc) next.set('location', loc);
              const qs = next.toString();
              navigate(qs ? `/jobs?${qs}` : '/jobs');
            }}
          >
            <label>
              <Search size={16} strokeWidth={1.5} />
              <input name="q" aria-label="Role or keyword" placeholder="Role or keyword" />
            </label>
            <span className="search-divider" />
            <label>
              <MapPin size={16} strokeWidth={1.5} />
              <input name="location" aria-label="City or remote" placeholder="City or remote" />
            </label>
            <button className="button" type="submit">
              Search roles
            </button>
          </form>

          <div className="popular">
            <span>Popular</span>
            <Link to="/jobs?q=Product%20Designer">Product Designer</Link>
            <Link to="/jobs?q=Frontend%20Engineer">Frontend Engineer</Link>
            <Link to="/jobs?q=Data%20Analyst">Data Analyst</Link>
          </div>
        </div>

        <aside className="evidence-sheet" aria-label="Sample match evidence preview">
          <div className="evidence-head">
            <div className="evidence-role">
              <span className="evidence-label">Match evidence</span>
              <h2>Senior Product Engineer</h2>
              <p>Northwind Labs · Remote · Full-time</p>
            </div>
            <div className="evidence-score">
              <strong>
                84<small>/100</small>
              </strong>
              <span>Strong alignment</span>
            </div>
          </div>

          <div className="evidence-bars">
            <div className="evidence-bar-row">
              <div className="evidence-bar-meta">
                <span>Required skills</span>
                <strong>6/6</strong>
              </div>
              <div className="score-meter-track">
                <div className="score-meter-fill" style={{ width: '100%' }} />
              </div>
            </div>
            <div className="evidence-bar-row">
              <div className="evidence-bar-meta">
                <span>Experience level</span>
                <strong>5+ yrs</strong>
              </div>
              <div className="score-meter-track">
                <div className="score-meter-fill muted" style={{ width: '85%' }} />
              </div>
            </div>
            <div className="evidence-bar-row">
              <div className="evidence-bar-meta">
                <span>Domain context</span>
                <strong>B2B SaaS</strong>
              </div>
              <div className="score-meter-track">
                <div className="score-meter-fill muted" style={{ width: '78%' }} />
              </div>
            </div>
          </div>

          <div className="evidence-skills">
            <div className="evidence-skill-row">
              <span>
                <Check size={16} strokeWidth={1.5} className="dot-positive" />
                TypeScript, React, Node.js
              </span>
              <small>Verified in resume</small>
            </div>
            <div className="evidence-skill-row">
              <span>
                <Check size={16} strokeWidth={1.5} className="dot-positive" />
                Design systems &amp; accessibility
              </span>
              <small>2 prior roles</small>
            </div>
            <div className="evidence-skill-row">
              <span>
                <Minus size={16} strokeWidth={1.5} className="dot-muted" />
                GraphQL federation
              </span>
              <small>Preferred, not listed</small>
            </div>
          </div>

          <div className="evidence-foot">
            <span>Advisory score</span>
            <span>Deterministic + AI evidence</span>
          </div>
        </aside>
      </section>

      <section className="trust wrap">
        <span>Structured hiring workflow</span>
        <div>
          <span>Role discovery</span>
          <span>PDF resume parsing</span>
          <span>Explainable matching</span>
          <span>Pipeline tracking</span>
        </div>
      </section>

      <section className="features wrap" id="features">
        <div>
          <span className="section-kicker">How it works</span>
          <h2>One workspace for candidates and hiring teams</h2>
        </div>
        <div className="feature-note">
          <p>
            Keep job discovery, resume analysis, and candidate review grounded in structured
            records rather than opaque scores.
          </p>
          <Link to="/jobs">
            Explore open roles <ArrowRight size={16} strokeWidth={1.5} />
          </Link>
        </div>
      </section>

      <section className="feature-grid wrap">
        <article>
          <span className="feature-icon">
            <Search size={16} strokeWidth={1.5} />
          </span>
          <h3>Search open roles</h3>
          <p>
            Filter positions by title, location, work mode, experience level, and salary range.
          </p>
        </article>
        <article>
          <span className="feature-icon">
            <FileCheck2 size={16} strokeWidth={1.5} />
          </span>
          <h3>Inspect match evidence</h3>
          <p>
            See which required skills match your profile, where gaps sit, and how each score is
            weighted.
          </p>
        </article>
        <article id="recruiters">
          <span className="feature-icon">
            <BriefcaseBusiness size={16} strokeWidth={1.5} />
          </span>
          <h3>Manage hiring stages</h3>
          <p>
            Move applicants from review through scheduled interviews and offers with private
            recruiter notes.
          </p>
        </article>
      </section>

      <footer className="wrap">
        <Brand />
        <span>Job search and applicant tracking</span>
        <span>© 2026 HireAI</span>
      </footer>
    </main>
  );
}

function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { login, register, user } = useAuth();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const schema =
    mode === 'register'
      ? z.object({
          fullName: z.string().min(2, 'Enter your full name'),
          email: z.string().email('Enter a valid email'),
          password: z.string().min(10, 'Use at least 10 characters'),
          role: z.enum(['candidate', 'recruiter']),
        })
      : z.object({
          email: z.string().email('Enter a valid email'),
          password: z.string().min(1, 'Enter your password'),
        });

  const form = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues:
      mode === 'register'
        ? { fullName: '', email: '', password: '', role: 'candidate' }
        : { email: '', password: '' },
  });

  if (user && !submitted) return <Navigate to={`/${user.role}/dashboard`} replace />;

  const submit = form.handleSubmit(async (values: any) => {
    setBusy(true);
    setSubmitted(true);
    try {
      if (mode === 'login') {
        await login(values.email, values.password);
        const me = await api<User>('/auth/me');
        nav(`/${me.role}/dashboard`);
      } else {
        const verificationToken = await register(
          values as {
            fullName: string;
            email: string;
            password: string;
            role: 'candidate' | 'recruiter';
          },
        );
        if (verificationToken) {
          nav(`/verify-email?token=${encodeURIComponent(verificationToken)}`);
        } else {
          nav(values.role === 'recruiter' ? '/recruiter/company' : '/candidate/profile');
        }
      }
    } catch (error) {
      setSubmitted(false);
      toast.error(error instanceof Error ? error.message : 'Could not sign in');
    } finally {
      setBusy(false);
    }
  });

  return (
    <div className="auth-screen">
      <header className="auth-nav">
        <Brand />
        <Link to="/jobs">
          Browse jobs <ArrowRight size={16} strokeWidth={1.5} />
        </Link>
      </header>

      <section className="auth-card">
        <span className="section-kicker">
          {mode === 'login' ? 'Account access' : 'New account'}
        </span>
        <h1>{mode === 'login' ? 'Sign in to HireAI' : 'Create your account'}</h1>
        <p>
          {mode === 'login'
            ? 'Access your applications, saved roles, or hiring pipeline.'
            : 'Set up a candidate or recruiter workspace.'}
        </p>

        <form onSubmit={submit} className="form-stack">
          {mode === 'register' && (
            <Field
              label="Full name"
              error={String(form.formState.errors.fullName?.message ?? '') || undefined}
            >
              <input {...form.register('fullName')} placeholder="Jordan Lee" />
            </Field>
          )}
          <Field
            label="Email address"
            error={String(form.formState.errors.email?.message ?? '') || undefined}
          >
            <input
              type="email"
              {...form.register('email')}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </Field>
          <Field
            label="Password"
            error={String(form.formState.errors.password?.message ?? '') || undefined}
          >
            <input
              type="password"
              {...form.register('password')}
              placeholder={mode === 'register' ? 'At least 10 characters' : 'Password'}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            />
          </Field>
          {mode === 'register' && (
            <Field label="Account type">
              <select {...form.register('role')}>
                <option value="candidate">Candidate</option>
                <option value="recruiter">Recruiter</option>
              </select>
            </Field>
          )}
          {mode === 'login' && (
            <Link className="form-aux" to="/forgot-password">
              Forgot password
            </Link>
          )}
          <button className="button button-hero full" disabled={busy}>
            {busy ? 'Signing in…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'login' ? (
            <>
              New to HireAI? <Link to="/register">Create an account</Link>
            </>
          ) : (
            <>
              Already have an account? <Link to="/login">Sign in</Link>
            </>
          )}
        </div>
      </section>

      <p className="auth-footer">
        Your account data is scoped to your role and used only for your hiring workflow.
      </p>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

const roleNav: Record<User['role'], [string, string, typeof LayoutDashboard][]> = {
  candidate: [
    ['/candidate/dashboard', 'Overview', LayoutDashboard],
    ['/candidate/profile', 'Profile', UserRound],
    ['/candidate/resume', 'Resume', FileText],
    ['/candidate/jobs', 'Find jobs', Search],
    ['/candidate/saved-jobs', 'Saved jobs', Bookmark],
    ['/candidate/applications', 'Applications', ClipboardList],
    ['/candidate/interviews', 'Interviews', CalendarDays],
    ['/candidate/notifications', 'Notifications', Bell],
    ['/candidate/settings', 'Settings', Settings],
  ],
  recruiter: [
    ['/recruiter/dashboard', 'Overview', LayoutDashboard],
    ['/recruiter/company', 'Company profile', Building2],
    ['/recruiter/jobs', 'Job listings', BriefcaseBusiness],
    ['/recruiter/candidates', 'Candidates', Users],
    ['/recruiter/interviews', 'Interviews', CalendarDays],
    ['/recruiter/analytics', 'Analytics', ChartNoAxesCombined],
    ['/recruiter/settings', 'Settings', Settings],
  ],
  admin: [
    ['/admin/dashboard', 'Overview', LayoutDashboard],
    ['/admin/users', 'User accounts', Users],
    ['/admin/jobs', 'Job listings', BriefcaseBusiness],
    ['/admin/audit-logs', 'Audit logs', FileText],
    ['/admin/settings', 'Settings', Settings],
  ],
};

function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="public-shell">
      <header className="nav wrap">
        <Brand />
        <nav>
          <Link to="/jobs">Find jobs</Link>
          <Link to="/#features">Capabilities</Link>
        </nav>
        <div className="nav-actions">
          <Link className="sign-in" to="/login">
            Sign in
          </Link>
          <Link className="button button-small" to="/register">
            Get started
          </Link>
        </div>
      </header>
      <main className="public-shell-content">{children}</main>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { user, logout, loading } = useAuth();
  const { pathname } = useLocation();
  const [mobile, setMobile] = useState(false);

  if (!loading && !user) {
    return <PublicShell>{children}</PublicShell>;
  }

  const nav = roleNav[user?.role ?? 'candidate'];
  const currentTitle =
    nav.find(([to]) => pathname === to || pathname.startsWith(`${to}/`))?.[1] ?? 'Workspace';

  const doLogout = async () => {
    await logout();
    location.href = '/';
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobile ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <Brand />
          <button
            className="mobile-menu"
            onClick={() => setMobile(false)}
            aria-label="Close navigation"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="workspace-label">Workspace</div>
        <nav>
          {nav.map(([to, label, Icon]) => {
            const active = pathname === to || (to !== '/' && pathname.startsWith(`${to}/`));
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setMobile(false)}
                className={active ? 'active' : ''}
              >
                <Icon size={16} strokeWidth={1.5} />
                <span>{label}</span>
                {label === 'Notifications' && <NotificationCount />}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-mini">
            <span className="user-avatar">{user?.fullName?.slice(0, 1).toUpperCase() ?? 'U'}</span>
            <span>
              <b>{user?.fullName ?? 'Account'}</b>
              <small>{user?.role ?? 'member'}</small>
            </span>
          </div>
          <button className="logout-link" onClick={doLogout}>
            <LogOut size={16} strokeWidth={1.5} /> Sign out
          </button>
        </div>
      </aside>

      <div className="app-content">
        <header className="topbar">
          <button
            className="mobile-menu top-menu"
            onClick={() => setMobile(true)}
            aria-label="Open navigation"
          >
            <Menu size={18} strokeWidth={1.5} />
          </button>
          <div className="topbar-title">{currentTitle}</div>
          <div className="topbar-right">
            <Link
              to={
                user?.role === 'candidate'
                  ? '/candidate/notifications'
                  : user?.role === 'recruiter'
                    ? '/recruiter/interviews'
                    : '/admin/audit-logs'
              }
              className="icon-button"
              aria-label="Notifications"
            >
              <Bell size={18} strokeWidth={1.5} />
              <NotificationDot />
            </Link>
            <span className="top-avatar">{user?.fullName?.slice(0, 1).toUpperCase() ?? 'U'}</span>
          </div>
        </header>
        <main className="workspace-content">{children}</main>
      </div>

      {mobile && (
        <button
          className="sidebar-scrim"
          onClick={() => setMobile(false)}
          aria-label="Close menu"
        />
      )}
    </div>
  );
}

function NotificationDot() {
  const { user } = useAuth();
  const q = useData<{ unreadCount: number }>(['notification-count'], '/notifications', Boolean(user));
  return q.data?.unreadCount ? <i className="notification-dot" /> : null;
}

function NotificationCount() {
  const { user } = useAuth();
  const q = useData<{ unreadCount: number }>(['notification-count'], '/notifications', Boolean(user));
  return q.data?.unreadCount ? <span className="nav-count">{q.data.unreadCount}</span> : null;
}

function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        {eyebrow && <span className="section-kicker">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="page-header-action">{action}</div>}
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
}) {
  return (
    <article className="stat-card">
      <span className="stat-label">{label}</span>
      <strong>{value}</strong>
      {sub && <small>{sub}</small>}
    </article>
  );
}

function Card({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="data-card">
      <div className="card-heading">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function JobCard({
  job,
  saved = false,
  onSave,
}: {
  job: Job;
  saved?: boolean;
  onSave?: () => void;
}) {
  return (
    <article className="job-card">
      <div className="job-card-main">
        <div className="company-mark">{job.companyName?.slice(0, 1) || 'H'}</div>
        <div className="job-heading">
          <Link to={`/jobs/${job._id}`}>
            <h3>{job.title}</h3>
          </Link>
          <p>
            {job.companyName} · {job.location}
          </p>
        </div>
        {onSave && (
          <button
            className={`icon-button bookmark-button ${saved ? 'is-saved' : ''}`}
            onClick={onSave}
            title={saved ? 'Remove saved job' : 'Save job'}
            aria-label={saved ? 'Remove saved job' : 'Save job'}
          >
            <Bookmark size={16} strokeWidth={1.5} fill={saved ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      <div className="job-meta">
        <span>
          <MapPin size={14} strokeWidth={1.5} />
          {job.workMode}
        </span>
        <span>
          <BriefcaseBusiness size={14} strokeWidth={1.5} />
          {job.employmentType}
        </span>
        {job.experienceLevel && <span>{job.experienceLevel}</span>}
        {job.salaryMin && (
          <span>
            {job.currency ?? 'USD'} {job.salaryMin.toLocaleString()}
            {job.salaryMax ? `–${job.salaryMax.toLocaleString()}` : ''}
          </span>
        )}
      </div>

      <p className="job-desc">
        {job.description.slice(0, 190)}
        {job.description.length > 190 ? '…' : ''}
      </p>

      <div className="job-card-bottom">
        <div className="skill-chips">
          {job.requiredSkills?.slice(0, 4).map((skill) => (
            <span key={skill}>{skill}</span>
          ))}
        </div>
        <Link className="text-link" to={`/jobs/${job._id}`}>
          View role <ArrowRight size={14} strokeWidth={1.5} />
        </Link>
      </div>
    </article>
  );
}

function JobsPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [location, setLocation] = useState(params.get('location') ?? '');
  const [workMode, setWorkMode] = useState('');
  const [employment, setEmployment] = useState('');
  const [experience, setExperience] = useState('');
  const [sort, setSort] = useState('date');
  const [salaryMin, setSalaryMin] = useState('');
  const page = Number(params.get('page') ?? 1);
  const { user } = useAuth();

  const queryKey = ['jobs', params.toString(), workMode, employment, experience, sort, salaryMin];
  const path =
    '/jobs?' +
    params.toString() +
    (workMode ? '&workMode=' + encodeURIComponent(workMode) : '') +
    (employment ? '&employmentType=' + encodeURIComponent(employment) : '') +
    (experience ? '&experienceLevel=' + encodeURIComponent(experience) : '') +
    (salaryMin ? '&salaryMin=' + salaryMin : '') +
    (sort === 'salary' ? '&sort=salary' : '');

  const { data, isLoading, error } = useData<ApiList<Job>>(queryKey, path);
  const save = useMutation({
    mutationFn: (id: string) => api('/saved-jobs/' + id, { method: 'POST' }),
    onSuccess: () => toast.success('Role saved to your shortlist'),
    onError: (e) => toast.error(e.message),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    if (location) next.set('location', location);
    setParams(next);
  };

  const changePage = (newPage: number) => {
    const next = new URLSearchParams(params);
    if (newPage > 1) next.set('page', String(newPage));
    else next.delete('page');
    setParams(next);
  };

  const clearAll = () => {
    setQ('');
    setLocation('');
    setWorkMode('');
    setEmployment('');
    setExperience('');
    setSalaryMin('');
    setSort('date');
    setParams({});
  };

  return (
    <Shell>
      <PageHeader
        eyebrow="Discover"
        title="Open roles"
        description="Search published positions by keyword, location, work mode, and compensation"
      />

      <form className="filter-bar expanded-filters" onSubmit={submit}>
        <label>
          <Search size={16} strokeWidth={1.5} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" />
        </label>
        <label>
          <MapPin size={16} strokeWidth={1.5} />
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location"
          />
        </label>
        <select value={workMode} onChange={(e) => setWorkMode(e.target.value)} aria-label="Work mode">
          <option value="">Any work mode</option>
          <option>Remote</option>
          <option>Hybrid</option>
          <option>On-site</option>
        </select>
        <select
          value={employment}
          onChange={(e) => setEmployment(e.target.value)}
          aria-label="Employment type"
        >
          <option value="">Any employment</option>
          <option>Full-time</option>
          <option>Part-time</option>
          <option>Contract</option>
          <option>Internship</option>
        </select>
        <select
          value={experience}
          onChange={(e) => setExperience(e.target.value)}
          aria-label="Experience level"
        >
          <option value="">Any experience</option>
          {['Entry level', 'Junior', 'Mid-level', 'Senior', 'Lead'].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <input
          className="salary-filter"
          type="number"
          min="0"
          value={salaryMin}
          onChange={(e) => setSalaryMin(e.target.value)}
          placeholder="Min salary"
          aria-label="Minimum salary"
        />
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort roles">
          <option value="date">Newest</option>
          <option value="salary">Salary</option>
        </select>
        <button className="button" type="submit">
          <Filter size={16} strokeWidth={1.5} /> Filter
        </button>
        <button className="clear-filter" type="button" onClick={clearAll}>
          Reset
        </button>
      </form>

      {isLoading ? (
        <Busy />
      ) : error ? (
        <ErrorBox message={error.message} />
      ) : (
        <>
          <div className="results-line">
            {data?.pagination?.total ?? data?.data.length ?? 0} open roles{' '}
            <span>
              · Page {page} of {data?.pagination?.pages ?? 1}
            </span>
          </div>
          {data?.data.length ? (
            <>
              <div className="job-list">
                {data.data.map((job) => (
                  <JobCard
                    key={job._id}
                    job={job}
                    onSave={user?.role === 'candidate' ? () => save.mutate(job._id) : undefined}
                  />
                ))}
              </div>
              <div className="pagination-controls">
                <button
                  className="secondary-button"
                  disabled={page <= 1}
                  onClick={() => changePage(page - 1)}
                >
                  Previous
                </button>
                <span>
                  Page {page} of {data.pagination?.pages ?? 1}
                </span>
                <button
                  className="secondary-button"
                  disabled={page >= (data.pagination?.pages ?? 1)}
                  onClick={() => changePage(page + 1)}
                >
                  Next
                </button>
              </div>
            </>
          ) : (
            <Empty
              icon={Search}
              title="No matching roles"
              body="Try another keyword or clear active filters."
              action={
                <button className="secondary-button" onClick={clearAll}>
                  Clear filters
                </button>
              }
            />
          )}
        </>
      )}
    </Shell>
  );
}

function JobDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const q = useData<Job>(['job', id], `/jobs/${id}`);
  const [letter, setLetter] = useState('');
  const qc = useQueryClient();

  const apply = useMutation({
    mutationFn: () =>
      api(`/jobs/${id}/applications`, {
        method: 'POST',
        body: JSON.stringify({ coverLetter: letter }),
      }),
    onSuccess: () => {
      toast.success('Application submitted');
      void qc.invalidateQueries({ queryKey: ['candidate-apps'] });
    },
    onError: (e) => toast.error(e.message),
  });

  const save = useMutation({
    mutationFn: (jobId: string) => api(`/saved-jobs/${jobId}`, { method: 'POST' }),
    onSuccess: () => toast.success('Role saved'),
    onError: (e) => toast.error(e.message),
  });

  if (q.isLoading)
    return (
      <Shell>
        <Busy />
      </Shell>
    );
  if (q.error || !q.data)
    return (
      <Shell>
        <Empty
          icon={BriefcaseBusiness}
          title="Role unavailable"
          body="This listing may have closed or been removed."
          action={
            <Link className="button" to="/jobs">
              Browse open roles
            </Link>
          }
        />
      </Shell>
    );

  const job = q.data;
  return (
    <Shell>
      <Link className="back-link" to="/jobs">
        <ArrowLeft size={14} strokeWidth={1.5} /> Back to jobs
      </Link>

      <div className="job-detail-layout">
        <div>
          <div className="job-detail-head">
            <span className="company-mark large">{job.companyName.slice(0, 1)}</span>
            <div>
              <span className="section-kicker">{job.companyName}</span>
              <h1>{job.title}</h1>
              <p>
                {job.location} · {job.workMode} · {job.employmentType}
              </p>
            </div>
          </div>

          <div className="job-meta detail-meta">
            <span>{job.experienceLevel}</span>
            {job.salaryMin && (
              <span>
                {job.currency} {job.salaryMin.toLocaleString()}–{job.salaryMax?.toLocaleString()}
              </span>
            )}
          </div>

          <Card title="About the role">
            <p className="body-copy">{job.description}</p>
          </Card>

          {job.responsibilities && job.responsibilities.length > 0 && (
            <Card title="Responsibilities">
              <ul className="detail-list">
                {job.responsibilities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Card>
          )}

          {job.qualifications && job.qualifications.length > 0 && (
            <Card title="Qualifications">
              <ul className="detail-list">
                {job.qualifications.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="Skills">
            <div className="skill-chips large-chips">
              {job.requiredSkills?.map((skill) => (
                <span key={skill}>{skill}</span>
              ))}
            </div>
            {job.preferredSkills?.length > 0 && (
              <>
                <h3 className="minor-heading">Preferred</h3>
                <div className="skill-chips large-chips">
                  {job.preferredSkills.map((skill) => (
                    <span key={skill}>{skill}</span>
                  ))}
                </div>
              </>
            )}
          </Card>
        </div>

        <aside className="apply-card">
          <h2>Apply for this role</h2>
          <p>
            Your profile and attached resume will be shared with the recruiter managing this
            position.
          </p>

          {user?.role === 'candidate' ? (
            <>
              <label className="field">
                <span>
                  Cover note <small>(optional)</small>
                </span>
                <textarea
                  value={letter}
                  onChange={(e) => setLetter(e.target.value)}
                  rows={5}
                  maxLength={10000}
                  placeholder="Add context on relevant experience"
                />
              </label>
              <button
                className="button full"
                onClick={() => apply.mutate()}
                disabled={apply.isPending}
              >
                {apply.isPending ? 'Submitting…' : 'Submit application'}
              </button>
              <button
                className="secondary-button full"
                onClick={() => save.mutate(job._id)}
              >
                <Bookmark size={16} strokeWidth={1.5} /> Save role
              </button>
              <MatchInsight jobId={job._id} />
            </>
          ) : user ? (
            <p className="muted">Switch to a candidate account to submit an application.</p>
          ) : (
            <Link className="button full" to="/login">
              Sign in to apply
            </Link>
          )}
        </aside>
      </div>
    </Shell>
  );
}

function MatchInsight({ jobId }: { jobId: string }) {
  const [open, setOpen] = useState(false);
  const query = useQuery({
    queryKey: ['match', jobId],
    queryFn: () =>
      api<{
        score: number;
        explanation: string;
        requiredMatched: string[];
        requiredNotIdentified: string[];
        components: Record<string, number>;
        advisory: boolean;
      }>(`/ai/jobs/${jobId}/match`, { method: 'POST' }),
    enabled: open,
  });

  const gaps = useQuery({
    queryKey: ['skill-gaps', jobId],
    queryFn: () =>
      api<{
        matchingSkills: string[];
        requiredNotIdentified: string[];
        preferredNotIdentified: string[];
        recommendations: Array<{
          skill: string;
          learningTopics: string[];
          projectIdea: string;
        }>;
        relatedTechnologies: string[];
      }>(`/ai/jobs/${jobId}/skill-gaps`, { method: 'POST' }),
    enabled: open,
  });

  return (
    <div className="match-insight">
      <button className="text-link" onClick={() => setOpen(!open)}>
        <FileSearch size={16} strokeWidth={1.5} />
        {open ? 'Hide match evidence' : 'Inspect match evidence'}
      </button>

      {open &&
        (query.isLoading ? (
          <p className="muted">Evaluating role alignment…</p>
        ) : query.error ? (
          <ErrorBox message={query.error.message} />
        ) : (
          query.data && (
            <div className="score-block">
              <MatchMeter score={query.data.score} label="Advisory fit" />
              <p>{query.data.explanation}</p>
              <small>Advisory score based on profile evidence, not a hiring probability</small>

              <div className="skill-chips insight-skills">
                {query.data.requiredMatched.map((skill, idx) => (
                  <span key={`matched-${skill}-${idx}`}>Matched · {skill}</span>
                ))}
                {query.data.requiredNotIdentified.map((skill, idx) => (
                  <span key={`missing-${skill}-${idx}`}>Missing · {skill}</span>
                ))}
              </div>

              {gaps.data && gaps.data.recommendations.length > 0 && (
                <div className="gap-list">
                  <b>Skill gap notes</b>
                  {gaps.data.recommendations.map((item, idx) => (
                    <p key={`gap-${item.skill}-${idx}`}>
                      <strong>{item.skill}</strong> — {item.learningTopics.join(', ')}. Project:{' '}
                      {item.projectIdea}
                    </p>
                  ))}
                  {gaps.data.relatedTechnologies.length > 0 && (
                    <small>Related: {gaps.data.relatedTechnologies.join(', ')}</small>
                  )}
                </div>
              )}
            </div>
          )
        ))}
    </div>
  );
}

function CandidateDashboard() {
  const q = useData<Record<string, unknown>>(['candidate-dashboard'], '/candidates/me/dashboard');
  if (q.isLoading)
    return (
      <Shell>
        <Busy />
      </Shell>
    );
  if (q.error || !q.data)
    return (
      <Shell>
        <ErrorBox message={q.error?.message ?? 'Could not load dashboard'} />
      </Shell>
    );

  const d = q.data as {
    user: User;
    resume: { status: string; originalName: string } | null;
    applicationCount: number;
    underReview: number;
    savedJobs: number;
    profileCompletion: number;
    applications: Application[];
    interviews: Array<{ _id: string; startAt: string; interviewType: string }>;
    recommended: Job[];
  };

  return (
    <Shell>
      <PageHeader
        eyebrow="Candidate workspace"
        title="Overview"
        description="Application progress, resume status, and roles aligned with your profile"
        action={
          <Link className="button" to="/candidate/jobs">
            Find jobs
          </Link>
        }
      />

      <div className="stats-grid">
        <StatCard label="Applications" value={d.applicationCount} sub="Total submitted" />
        <StatCard label="In review" value={d.underReview} sub="Active hiring stages" />
        <StatCard label="Saved roles" value={d.savedJobs} sub="Shortlisted positions" />
        <StatCard
          label="Profile completeness"
          value={`${d.profileCompletion}%`}
          sub="Skills & experience"
        />
      </div>

      <div className="dashboard-grid">
        <Card
          title="Recent applications"
          action={
            <Link to="/candidate/applications" className="text-link">
              View all <ArrowRight size={14} strokeWidth={1.5} />
            </Link>
          }
        >
          {d.applications?.length ? (
            <div className="compact-list">
              {d.applications.slice(0, 5).map((app) => (
                <ApplicationRow key={app._id} application={app} />
              ))}
            </div>
          ) : (
            <Empty
              icon={ClipboardList}
              title="No applications yet"
              body="Browse open roles and submit your first application."
              action={
                <Link className="text-link" to="/jobs">
                  Browse jobs <ArrowRight size={14} strokeWidth={1.5} />
                </Link>
              }
            />
          )}
        </Card>

        <div className="stack-cards">
          <Card title="Resume status">
            <div className="resume-status">
              <span className={`status-dot ${d.resume?.status === 'completed' ? 'green' : ''}`} />
              <div>
                <b>{d.resume?.originalName ?? 'No resume uploaded'}</b>
                <small>{d.resume?.status ?? 'Upload a PDF to extract skills'}</small>
              </div>
            </div>
            <Link className="secondary-button full" to="/candidate/resume">
              Manage resume
            </Link>
          </Card>

          <Card title="Upcoming interviews">
            {d.interviews?.length ? (
              d.interviews.slice(0, 3).map((interview) => (
                <div className="interview-mini" key={interview._id}>
                  <CalendarDays size={16} strokeWidth={1.5} />
                  <span>
                    {new Date(interview.startAt).toLocaleString()}
                    <small>{interview.interviewType} interview</small>
                  </span>
                </div>
              ))
            ) : (
              <p className="muted">Scheduled interviews will appear here.</p>
            )}
          </Card>
        </div>
      </div>

      <Card
        title="Recommended roles"
        action={
          <Link className="text-link" to="/candidate/jobs">
            See all <ArrowRight size={14} strokeWidth={1.5} />
          </Link>
        }
      >
        {d.recommended?.length ? (
          <div className="job-list compact-jobs">
            {d.recommended.slice(0, 3).map((job) => (
              <JobCard key={job._id} job={job} />
            ))}
          </div>
        ) : (
          <Empty
            icon={UserRound}
            title="No recommendations yet"
            body="Add skills and preferred roles to your profile to surface matches."
            action={
              <Link to="/candidate/profile" className="text-link">
                Update profile
              </Link>
            }
          />
        )}
      </Card>
    </Shell>
  );
}

function ApplicationRow({ application }: { application: Application }) {
  const job = typeof application.jobId === 'string' ? null : application.jobId;
  return (
    <Link className="application-row" to={`/candidate/applications/${application._id}`}>
      <span className="company-mark small">{job?.companyName?.slice(0, 1) ?? 'H'}</span>
      <span className="application-main">
        <b>{job?.title ?? 'Job application'}</b>
        <small>
          {job?.companyName ?? ''} · Applied{' '}
          {new Date(application.appliedAt).toLocaleDateString()}
        </small>
      </span>
      <span
        className={`stage-pill ${application.currentStage.toLowerCase().replaceAll(' ', '-')}`}
      >
        {application.currentStage}
      </span>
      <ChevronRight size={16} strokeWidth={1.5} />
    </Link>
  );
}

function CandidateProfile() {
  const { user, refreshUser } = useAuth();
  const qc = useQueryClient();
  const form = useForm({
    resolver: zodResolver(
      z.object({
        fullName: z.string().min(2),
        headline: z.string().max(160),
        location: z.string().max(120),
        skills: z.string(),
        experienceLevel: z.string(),
        preferredTitles: z.string(),
        preferredLocations: z.string(),
        portfolio: z.string(),
        github: z.string(),
        linkedin: z.string(),
      }),
    ),
    defaultValues: {
      fullName: user?.fullName ?? '',
      headline: user?.headline ?? '',
      location: user?.location ?? '',
      skills: user?.skills?.join(', ') ?? '',
      experienceLevel: user?.experienceLevel ?? '',
      preferredTitles: user?.preferredTitles?.join(', ') ?? '',
      preferredLocations: user?.preferredLocations?.join(', ') ?? '',
      portfolio: user?.links?.portfolio ?? '',
      github: user?.links?.github ?? '',
      linkedin: user?.links?.linkedin ?? '',
    },
  });

  const save = useMutation({
    mutationFn: (v: Record<string, string>) =>
      api<User>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          headline: v.headline,
          location: v.location,
          skills: v.skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          experienceLevel: v.experienceLevel,
          preferredTitles: v.preferredTitles
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          preferredLocations: v.preferredLocations
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          links: Object.fromEntries(
            [
              ['portfolio', v.portfolio],
              ['github', v.github],
              ['linkedin', v.linkedin],
            ].filter(([, url]) => url),
          ),
        }),
      }),
    onSuccess: async () => {
      await refreshUser();
      await qc.invalidateQueries();
      toast.success('Profile saved');
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Shell>
      <PageHeader
        eyebrow="Your profile"
        title="Professional profile"
        description="Keep your skills, experience level, and role preferences current"
      />
      <form className="data-card form-grid" onSubmit={form.handleSubmit((v) => save.mutate(v))}>
        <Field label="Full name">
          <input value={user?.fullName ?? ''} disabled />
        </Field>
        <Field label="Professional headline" error={form.formState.errors.headline?.message}>
          <input
            {...form.register('headline')}
            placeholder="Product designer focused on systems"
          />
        </Field>
        <Field label="Location">
          <input {...form.register('location')} placeholder="City, country or remote" />
        </Field>
        <Field label="Experience level">
          <select {...form.register('experienceLevel')}>
            <option value="">Select level</option>
            {['Entry level', 'Junior', 'Mid-level', 'Senior', 'Lead', 'Executive'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field label="Skills (comma separated)">
          <textarea
            {...form.register('skills')}
            rows={3}
            placeholder="React, TypeScript, Product design"
          />
        </Field>
        <Field label="Preferred job titles">
          <input
            {...form.register('preferredTitles')}
            placeholder="Product Designer, UX Engineer"
          />
        </Field>
        <Field label="Preferred locations">
          <input {...form.register('preferredLocations')} placeholder="Remote, London" />
        </Field>
        <Field label="Portfolio URL">
          <input {...form.register('portfolio')} placeholder="https://" />
        </Field>
        <Field label="GitHub URL">
          <input {...form.register('github')} placeholder="https://github.com/" />
        </Field>
        <Field label="LinkedIn URL">
          <input {...form.register('linkedin')} placeholder="https://linkedin.com/in/" />
        </Field>
        <div className="form-actions">
          <button className="button" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </Shell>
  );
}

function ResumePage() {
  const qc = useQueryClient();
  const q = useData<{
    _id: string;
    originalName: string;
    byteSize: number;
    status: string;
    parsedData: Record<string, unknown>;
    errorMessage?: string;
  }>(['resume'], '/candidates/me/resume');
  const [file, setFile] = useState<File | null>(null);

  const upload = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Choose a PDF first');
      const data = new FormData();
      data.append('resume', file);
      return api('/candidates/me/resume', { method: 'POST', body: data });
    },
    onSuccess: () => {
      toast.success('Resume uploaded; analysis queued');
      setFile(null);
      void qc.invalidateQueries({ queryKey: ['resume'] });
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: () => api('/candidates/me/resume', { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Resume removed');
      void qc.invalidateQueries({ queryKey: ['resume'] });
    },
  });

  useEffect(() => {
    if (q.data?.status === 'queued' || q.data?.status === 'processing') {
      const id = setInterval(() => void qc.invalidateQueries({ queryKey: ['resume'] }), 2500);
      return () => clearInterval(id);
    }
  }, [q.data?.status, qc]);

  const download = async () => {
    try {
      const response = await fetch('/api/v1/candidates/me/resume/download', {
        credentials: 'include',
        headers: { Authorization: `Bearer ${getAccessToken()}` },
      });
      if (!response.ok) {
        const b = await response.json();
        throw new Error(b.error.message);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = q.data?.originalName ?? 'resume.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Download failed');
    }
  };

  const r = q.data;
  return (
    <Shell>
      <PageHeader
        eyebrow="Resume"
        title="Resume and analysis"
        description="Upload a PDF privately and review extracted skills before applying"
      />
      <div className="resume-layout">
        <div className="stack-cards">
          <Card title="Your resume">
            <div className="upload-zone">
              <span className="upload-icon">
                <Upload size={18} strokeWidth={1.5} />
              </span>
              <h3>{r ? r.originalName : 'Upload PDF resume'}</h3>
              <p>PDF only · Maximum 5 MB</p>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              {file && (
                <div className="file-selected">
                  {file.name} <span>{(file.size / 1024).toFixed(0)} KB</span>
                </div>
              )}
              <button
                className="button"
                disabled={!file || upload.isPending}
                onClick={() => upload.mutate()}
              >
                {upload.isPending ? 'Uploading…' : r ? 'Replace resume' : 'Upload resume'}
              </button>
            </div>

            {r && (
              <div className="resume-actions">
                <span className={`status-pill ${r.status}`}>{r.status}</span>
                <button className="secondary-button" onClick={download}>
                  <Download size={14} strokeWidth={1.5} /> Download
                </button>
                <button className="danger-text" onClick={() => remove.mutate()}>
                  <Trash2 size={14} strokeWidth={1.5} /> Delete
                </button>
              </div>
            )}
            {r?.errorMessage && <ErrorBox message={r.errorMessage} />}
          </Card>

          <Card title="Processing stages">
            <ol className="process-list">
              <li className={r ? 'done' : ''}>
                <span>1</span>
                <div>
                  <b>Private storage</b>
                  <small>PDF signature verified before saving</small>
                </div>
              </li>
              <li
                className={
                  r?.status === 'queued' || r?.status === 'processing' || r?.status === 'completed'
                    ? 'done'
                    : ''
                }
              >
                <span>2</span>
                <div>
                  <b>Text extraction</b>
                  <small>Background worker reads document text</small>
                </div>
              </li>
              <li className={r?.status === 'completed' ? 'done' : ''}>
                <span>3</span>
                <div>
                  <b>Structured parsing</b>
                  <small>Skills and history extracted for review</small>
                </div>
              </li>
            </ol>
          </Card>
        </div>

        <Card title="Extracted information">
          <p className="muted">
            Extracted entries are advisory suggestions and never overwrite your saved profile.
          </p>
          {r?.status === 'completed' ? (
            <ResumeAnalysis data={r.parsedData} />
          ) : r?.status === 'processing' || r?.status === 'queued' ? (
            <div className="processing-state">
              <span className="spinner" /> Resume analysis is {r.status}…
            </div>
          ) : (
            <Empty
              icon={FileText}
              title="No analysis yet"
              body="Upload a PDF resume to inspect extracted skills and sections."
            />
          )}
        </Card>
      </div>
    </Shell>
  );
}

function ResumeAnalysis({ data }: { data: Record<string, unknown> }) {
  const skills = data.skills as
    | Array<{ name: string; category: string; evidence: string }>
    | undefined;
  const experience = data.experience as
    | Array<{ title: string; company: string; description: string[] }>
    | undefined;
  const education = data.education as
    | Array<{ degree: string; institution: string }>
    | undefined;

  return (
    <div className="analysis-content">
      {typeof data.summary === 'string' && data.summary && (
        <p className="body-copy">{data.summary}</p>
      )}
      <h3>Identified skills</h3>
      <div className="skill-chips">
        {skills?.map((s) => (
          <span key={s.name} title={s.evidence}>
            {s.name}
          </span>
        ))}
      </div>
      {!skills?.length && <p className="muted">No skills identified in extracted text.</p>}

      <h3>Experience</h3>
      {experience?.length ? (
        experience.map((x, i) => (
          <div className="timeline-item" key={`${x.title}-${i}`}>
            <b>{x.title}</b>
            <small>{x.company}</small>
            <p>{x.description?.join(' ')}</p>
          </div>
        ))
      ) : (
        <p className="muted">No work experience section extracted.</p>
      )}

      <h3>Education</h3>
      {education?.length ? (
        education.map((x, i) => (
          <p className="muted" key={i}>
            {x.degree} · {x.institution}
          </p>
        ))
      ) : (
        <p className="muted">No education entries extracted.</p>
      )}
    </div>
  );
}

function CandidateApplications() {
  const q = useData<ApiList<Application>>(['candidate-apps'], '/applications/me');
  return (
    <Shell>
      <PageHeader
        eyebrow="Applications"
        title="Submitted applications"
        description="Track stage updates and match evidence for each role"
      />
      {q.isLoading ? (
        <Busy />
      ) : q.error ? (
        <ErrorBox message={q.error.message} />
      ) : q.data?.data.length ? (
        <div className="data-card compact-list">
          {q.data.data.map((a) => (
            <ApplicationRow key={a._id} application={a} />
          ))}
        </div>
      ) : (
        <Empty
          icon={ClipboardList}
          title="No applications yet"
          body="Applications you submit will appear here."
          action={
            <Link className="button" to="/jobs">
              Find jobs
            </Link>
          }
        />
      )}
    </Shell>
  );
}

function ApplicationDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const q = useData<Application>(['application', id], `/applications/${id}`);

  const withdraw = useMutation({
    mutationFn: () => api(`/applications/${id}/withdraw`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('Application withdrawn');
      void qc.invalidateQueries({ queryKey: ['application', id] });
    },
    onError: (e) => toast.error(e.message),
  });

  if (q.isLoading)
    return (
      <Shell>
        <Busy />
      </Shell>
    );
  if (q.error || !q.data)
    return (
      <Shell>
        <ErrorBox message={q.error?.message ?? 'Application unavailable'} />
      </Shell>
    );

  const a = q.data;
  const job = typeof a.jobId === 'string' ? null : a.jobId;

  return (
    <Shell>
      <Link className="back-link" to="/candidate/applications">
        <ArrowLeft size={14} strokeWidth={1.5} /> Applications
      </Link>
      <PageHeader
        eyebrow="Application"
        title={job?.title ?? 'Application details'}
        description={`${job?.companyName ?? ''} · Submitted ${new Date(a.appliedAt).toLocaleDateString()}`}
        action={
          ['Applied', 'Under Review'].includes(a.currentStage) && (
            <button
              className="secondary-button danger-button"
              onClick={() => withdraw.mutate()}
            >
              Withdraw application
            </button>
          )
        }
      />

      <div className="detail-two-col">
        <div>
          <Card title="Stage history">
            <span
              className={`stage-pill ${a.currentStage.toLowerCase().replaceAll(' ', '-')}`}
            >
              {a.currentStage}
            </span>
            <div className="timeline">
              {a.statusHistory?.map((h, i) => (
                <div className="timeline-item" key={i}>
                  <span className="timeline-dot" />
                  <b>{h.newStatus}</b>
                  <small>{new Date(h.timestamp).toLocaleString()}</small>
                  {h.explanation && <p>{h.explanation}</p>}
                </div>
              ))}
            </div>
          </Card>

          <Card title="Match evidence">
            <MatchMeter score={a.matchScore} label="Advisory alignment" />
            <p className="body-copy" style={{ marginTop: 12 }}>
              {a.matchExplanation || 'Match details are being prepared.'}
            </p>
            <small className="muted">Advisory score based on available profile evidence.</small>
          </Card>
        </div>

        <Card title="Role summary">
          {job && (
            <>
              <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 500 }}>{job.title}</h3>
              <p className="muted" style={{ margin: '0 0 12px' }}>
                {job.companyName} · {job.location}
              </p>
              <p className="body-copy">{job.description}</p>
            </>
          )}
        </Card>
      </div>
    </Shell>
  );
}

function SavedJobs() {
  const q = useData<ApiList<{ _id: string; jobId: Job }>>(['saved-jobs'], '/saved-jobs');
  const qc = useQueryClient();
  const remove = useMutation({
    mutationFn: (id: string) => api(`/saved-jobs/${id}`, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['saved-jobs'] }),
  });

  return (
    <Shell>
      <PageHeader
        eyebrow="Shortlist"
        title="Saved jobs"
        description="Roles you bookmarked to revisit or apply to later"
      />
      {q.isLoading ? (
        <Busy />
      ) : q.error ? (
        <ErrorBox message={q.error.message} />
      ) : q.data?.data.length ? (
        <div className="job-list">
          {q.data.data
            .filter((r) => r.jobId)
            .map((r) => (
              <JobCard
                key={r._id}
                job={r.jobId}
                saved
                onSave={() => remove.mutate(r.jobId._id)}
              />
            ))}
        </div>
      ) : (
        <Empty
          icon={Bookmark}
          title="No saved jobs"
          body="Save open positions to keep track of them here."
          action={
            <Link to="/jobs" className="button">
              Find jobs
            </Link>
          }
        />
      )}
    </Shell>
  );
}

function Notifications() {
  const q = useData<ApiList<Record<string, unknown>>>(['notifications'], '/notifications');
  const qc = useQueryClient();
  const read = useMutation({
    mutationFn: (id: string) => api(`/notifications/${id}/read`, { method: 'PATCH' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notifications'] });
      void qc.invalidateQueries({ queryKey: ['notification-count'] });
    },
  });
  const all = useMutation({
    mutationFn: () => api('/notifications/read-all', { method: 'POST' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notifications'] });
      void qc.invalidateQueries({ queryKey: ['notification-count'] });
    },
  });

  return (
    <Shell>
      <PageHeader
        eyebrow="Updates"
        title="Notifications"
        description="Stage changes and scheduled interview notices"
        action={
          <button className="secondary-button" onClick={() => all.mutate()}>
            <CheckCheck size={16} strokeWidth={1.5} /> Mark all read
          </button>
        }
      />
      {q.isLoading ? (
        <Busy />
      ) : q.data?.data.length ? (
        <div className="data-card compact-list">
          {q.data.data.map((n) => (
            <div className={`notification-row ${n.readAt ? '' : 'unread'}`} key={String(n._id)}>
              <span className="notification-icon">
                <Bell size={16} strokeWidth={1.5} />
              </span>
              <div>
                <b>{String(n.title)}</b>
                <p>{String(n.message)}</p>
                <small>{new Date(String(n.createdAt)).toLocaleString()}</small>
              </div>
              {!n.readAt && (
                <button className="text-link" onClick={() => read.mutate(String(n._id))}>
                  Mark read
                </button>
              )}
              {Boolean(n.relatedResource) && (
                <Link to={String(n.relatedResource)} className="icon-button" aria-label="Open">
                  <ArrowUpRight size={16} strokeWidth={1.5} />
                </Link>
              )}
            </div>
          ))}
        </div>
      ) : (
        <Empty
          icon={Bell}
          title="No unread updates"
          body="Application stage changes and interview notices appear here."
        />
      )}
    </Shell>
  );
}

function CandidateInterviews() {
  const q = useData<ApiList<Record<string, unknown>>>(
    ['candidate-interviews'],
    '/interviews',
  );
  return (
    <Shell>
      <PageHeader
        eyebrow="Schedule"
        title="Interviews"
        description="Upcoming conversations and meeting links"
      />
      {q.isLoading ? (
        <Busy />
      ) : q.data?.data.length ? (
        <div className="data-card compact-list">
          {q.data.data.map((i) => (
            <div className="interview-row" key={String(i._id)}>
              <CalendarDays size={18} strokeWidth={1.5} />
              <div>
                <b>
                  {new Date(String(i.startAt)).toLocaleString(undefined, {
                    dateStyle: 'full',
                    timeStyle: 'short',
                  })}
                </b>
                <small>
                  {String(i.interviewType)} · {String(i.timezone)} · {String(i.status)}
                </small>
                {Boolean(i.meetingUrl) && (
                  <a
                    href={String(i.meetingUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-link"
                  >
                    Open meeting link <ArrowUpRight size={14} strokeWidth={1.5} />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty
          icon={CalendarDays}
          title="No interviews scheduled"
          body="Interview times and meeting details will appear here once scheduled."
        />
      )}
    </Shell>
  );
}

function RankedStages({ stages }: { stages: Array<{ _id: string; count: number }> }) {
  if (!stages.length) {
    return <p className="muted chart-empty">Stage distribution appears once applications arrive.</p>;
  }
  const maxCount = Math.max(...stages.map((s) => s.count), 1);
  return (
    <div className="ranked-stages">
      {stages.map((stage, idx) => {
        const pct = Math.round((stage.count / maxCount) * 100);
        return (
          <div className="ranked-stage-row" key={stage._id}>
            <div className="ranked-stage-meta">
              <span>{stage._id}</span>
              <b>{stage.count}</b>
            </div>
            <div className="score-meter-track">
              <div
                className={`score-meter-fill ${idx === 0 ? '' : 'muted'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RecruiterDashboard() {
  const q = useData<{
    activeJobs: number;
    totalApplications: number;
    newApplications: number;
    shortlisted: number;
    interviews: number;
    offers: number;
    stages: Array<{ _id: string; count: number }>;
    applicationsOverTime: Array<{ _id: string; count: number }>;
  }>(['analytics-overview'], '/recruiter/analytics/overview');

  const jobs = useData<ApiList<Job>>(['recruiter-jobs'], '/recruiter/jobs');

  return (
    <Shell>
      <PageHeader
        eyebrow="Recruiter workspace"
        title="Hiring overview"
        description="Active roles and application volume across your open listings"
        action={
          <Link className="button" to="/recruiter/jobs/new">
            <Plus size={16} strokeWidth={1.5} /> Create job
          </Link>
        }
      />

      {q.isLoading ? (
        <Busy />
      ) : q.error ? (
        <ErrorBox message={q.error.message} />
      ) : (
        <>
          <div className="stats-grid">
            <StatCard label="Active jobs" value={q.data?.activeJobs ?? 0} sub="Published listings" />
            <StatCard
              label="Applications"
              value={q.data?.totalApplications ?? 0}
              sub="All-time received"
            />
            <StatCard
              label="New applications"
              value={q.data?.newApplications ?? 0}
              sub="Awaiting review"
            />
            <StatCard
              label="Interviews"
              value={q.data?.interviews ?? 0}
              sub="Scheduled conversations"
            />
          </div>

          <div className="dashboard-grid recruiter-charts">
            <Card title="Applications · last 30 days">
              <Chart
                data={(q.data?.applicationsOverTime ?? []).map((r) => ({
                  date: r._id,
                  count: r.count,
                }))}
                dataKey="count"
                xKey="date"
              />
            </Card>
            <Card title="Hiring stages">
              <RankedStages stages={q.data?.stages ?? []} />
            </Card>
          </div>

          <Card
            title="Your job listings"
            action={
              <Link className="text-link" to="/recruiter/jobs">
                Manage jobs <ArrowRight size={14} strokeWidth={1.5} />
              </Link>
            }
          >
            {jobs.isLoading ? (
              <Busy />
            ) : jobs.data?.data.length ? (
              <div className="compact-list">
                {jobs.data.data.slice(0, 6).map((job) => (
                  <div className="application-row" key={job._id}>
                    <span className="company-mark small">{job.companyName.slice(0, 1)}</span>
                    <span className="application-main">
                      <b>{job.title}</b>
                      <small>
                        {job.location} · {job.status}
                      </small>
                    </span>
                    <Link
                      className="text-link"
                      to={`/recruiter/jobs/${job._id}/applicants`}
                    >
                      Applicants <ArrowRight size={14} strokeWidth={1.5} />
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <Empty
                icon={BriefcaseBusiness}
                title="No jobs published"
                body="Create a draft and publish it when the role details are ready."
                action={
                  <Link className="button" to="/recruiter/jobs/new">
                    Create job
                  </Link>
                }
              />
            )}
          </Card>
        </>
      )}
    </Shell>
  );
}

function Chart({
  data,
  dataKey,
  xKey,
}: {
  data: Array<Record<string, string | number>>;
  dataKey: string;
  xKey: string;
}) {
  if (!data.length) {
    return (
      <p className="muted chart-empty">
        Analytics will appear once applications are recorded.
      </p>
    );
  }
  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(237, 237, 237, 0.08)" vertical={false} />
          <XAxis
            dataKey={xKey}
            stroke="#85858b"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#85858b"
            fontSize={12}
            width={32}
            tickLine={false}
            axisLine={false}
          />
          <ChartTooltip
            contentStyle={{
              background: '#19191b',
              border: '1px solid rgba(237, 237, 237, 0.14)',
              borderRadius: 8,
              color: '#ededed',
              fontSize: 12,
            }}
          />
          <Bar dataKey={dataKey} fill="#4f7cff" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function RecruiterJobs() {
  const q = useData<ApiList<Job>>(['recruiter-jobs'], '/recruiter/jobs');
  const qc = useQueryClient();
  const action = useMutation({
    mutationFn: ({ id, op }: { id: string; op: string }) =>
      api(`/jobs/${id}/${op}`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('Job updated');
      void qc.invalidateQueries({ queryKey: ['recruiter-jobs'] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Shell>
      <PageHeader
        eyebrow="Role management"
        title="Job listings"
        description="Create, publish, and manage open roles"
        action={
          <Link className="button" to="/recruiter/jobs/new">
            <Plus size={16} strokeWidth={1.5} /> Create job
          </Link>
        }
      />
      {q.isLoading ? (
        <Busy />
      ) : q.error ? (
        <ErrorBox message={q.error.message} />
      ) : q.data?.data.length ? (
        <div className="job-manage-list">
          {q.data.data.map((job) => (
            <article className="managed-job" key={job._id}>
              <div>
                <span className={`status-pill ${job.status}`}>{job.status}</span>
                <h3>{job.title}</h3>
                <p>
                  {job.companyName} · {job.location} · {job.employmentType}
                </p>
              </div>
              <div className="managed-actions">
                <Link
                  className="secondary-button"
                  to={`/recruiter/jobs/${job._id}/applicants`}
                >
                  <Users size={16} strokeWidth={1.5} /> Applicants
                </Link>
                <Link
                  className="icon-button"
                  to={`/recruiter/jobs/${job._id}/edit`}
                  title="Edit job"
                  aria-label="Edit job"
                >
                  <FileText size={16} strokeWidth={1.5} />
                </Link>
                {job.status === 'draft' ? (
                  <button
                    className="secondary-button"
                    onClick={() => action.mutate({ id: job._id, op: 'publish' })}
                  >
                    <Play size={14} strokeWidth={1.5} /> Publish
                  </button>
                ) : job.status === 'published' ? (
                  <button
                    className="secondary-button"
                    onClick={() => action.mutate({ id: job._id, op: 'pause' })}
                  >
                    <Pause size={14} strokeWidth={1.5} /> Pause
                  </button>
                ) : (
                  <button
                    className="secondary-button"
                    onClick={() => action.mutate({ id: job._id, op: 'publish' })}
                  >
                    <Play size={14} strokeWidth={1.5} /> Reopen
                  </button>
                )}
                <button
                  className="icon-button"
                  title="Duplicate"
                  aria-label="Duplicate"
                  onClick={() => action.mutate({ id: job._id, op: 'duplicate' })}
                >
                  <Copy size={16} strokeWidth={1.5} />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          icon={BriefcaseBusiness}
          title="No job listings"
          body="Start with a draft, then preview and publish it."
          action={
            <Link className="button" to="/recruiter/jobs/new">
              Create job
            </Link>
          }
        />
      )}
    </Shell>
  );
}

const jobSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(40),
  location: z.string().min(2),
  workMode: z.enum(['Remote', 'Hybrid', 'On-site']),
  employmentType: z.enum(['Full-time', 'Part-time', 'Contract', 'Internship']),
  experienceLevel: z.string().min(1),
  requiredSkills: z.string().min(1),
  preferredSkills: z.string(),
  salaryMin: z.string(),
  salaryMax: z.string(),
  currency: z.string().length(3),
  responsibilities: z.string(),
  qualifications: z.string(),
  benefits: z.string(),
  status: z.enum(['draft', 'published']),
});
type JobValues = z.infer<typeof jobSchema>;

function JobEditor({ edit = false }: { edit?: boolean }) {
  const { id } = useParams();
  const nav = useNavigate();
  const q = useData<Job>(['edit-job', id], '/recruiter/jobs/' + id, edit);
  const form = useForm<JobValues>({
    resolver: zodResolver(jobSchema),
    values:
      edit && q.data
        ? {
            title: q.data.title,
            description: q.data.description,
            location: q.data.location,
            workMode: q.data.workMode as JobValues['workMode'],
            employmentType: q.data.employmentType as JobValues['employmentType'],
            experienceLevel: q.data.experienceLevel,
            requiredSkills: q.data.requiredSkills.join(', '),
            preferredSkills: q.data.preferredSkills.join(', '),
            salaryMin: String(q.data.salaryMin ?? ''),
            salaryMax: String(q.data.salaryMax ?? ''),
            currency: q.data.currency ?? 'USD',
            responsibilities: q.data.responsibilities?.join('\n') ?? '',
            qualifications: q.data.qualifications?.join('\n') ?? '',
            benefits: q.data.benefits?.join('\n') ?? '',
            status: q.data.status === 'published' ? 'published' : 'draft',
          }
        : undefined,
    defaultValues: {
      workMode: 'Remote',
      employmentType: 'Full-time',
      experienceLevel: 'Any',
      requiredSkills: '',
      preferredSkills: '',
      salaryMin: '',
      salaryMax: '',
      currency: 'USD',
      responsibilities: '',
      qualifications: '',
      benefits: '',
      status: 'draft',
    },
  });

  const save = useMutation({
    mutationFn: async (v: JobValues) => {
      const input = {
        ...v,
        requiredSkills: v.requiredSkills
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean),
        preferredSkills: v.preferredSkills
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean),
        responsibilities: v.responsibilities
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean),
        qualifications: v.qualifications
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean),
        benefits: v.benefits
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean),
        salaryMin: v.salaryMin ? Number(v.salaryMin) : undefined,
        salaryMax: v.salaryMax ? Number(v.salaryMax) : undefined,
      };
      return api<Job>(edit ? '/jobs/' + id : '/jobs', {
        method: edit ? 'PATCH' : 'POST',
        body: JSON.stringify(input),
      });
    },
    onSuccess: () => {
      toast.success('Job listing saved');
      nav('/recruiter/jobs');
    },
    onError: (e) => toast.error(e.message),
  });

  const assist = useMutation({
    mutationFn: () =>
      api<{
        description: string;
        responsibilities: string[];
        qualifications: string[];
      }>('/ai/jobs/' + id + '/description-assistant', { method: 'POST' }),
    onSuccess: (data) => {
      form.setValue('description', data.description);
      form.setValue('responsibilities', data.responsibilities.join('\n'));
      form.setValue('qualifications', data.qualifications.join('\n'));
      toast.success('Draft description inserted for review');
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Shell>
      <PageHeader
        eyebrow="Role management"
        title={edit ? 'Edit job listing' : 'Create job'}
        description="Define role requirements and publish when ready"
      />
      <form className="data-card form-grid" onSubmit={form.handleSubmit((v) => save.mutate(v))}>
        {edit && (
          <div className="assistant-action">
            <span className="muted">
              Draft suggestions are inserted into the form for review before saving.
            </span>
            <button
              className="secondary-button"
              type="button"
              onClick={() => assist.mutate()}
              disabled={assist.isPending}
            >
              <ListChecks size={16} strokeWidth={1.5} />
              {assist.isPending ? 'Drafting…' : 'Draft description'}
            </button>
          </div>
        )}
        <Field label="Job title" error={form.formState.errors.title?.message}>
          <input {...form.register('title')} placeholder="Senior Product Designer" />
        </Field>
        <Field label="Location">
          <input {...form.register('location')} placeholder="Remote or city" />
        </Field>
        <Field label="Work mode">
          <select {...form.register('workMode')}>
            <option>Remote</option>
            <option>Hybrid</option>
            <option>On-site</option>
          </select>
        </Field>
        <Field label="Employment type">
          <select {...form.register('employmentType')}>
            <option>Full-time</option>
            <option>Part-time</option>
            <option>Contract</option>
            <option>Internship</option>
          </select>
        </Field>
        <Field label="Experience level">
          <input {...form.register('experienceLevel')} placeholder="Mid-level" />
        </Field>
        <Field label="Currency">
          <input {...form.register('currency')} maxLength={3} />
        </Field>
        <Field label="Salary minimum">
          <input type="number" {...form.register('salaryMin')} placeholder="Optional" />
        </Field>
        <Field label="Salary maximum">
          <input type="number" {...form.register('salaryMax')} placeholder="Optional" />
        </Field>
        <Field
          label="Required skills (comma separated)"
          error={form.formState.errors.requiredSkills?.message}
        >
          <input
            {...form.register('requiredSkills')}
            placeholder="React, TypeScript, UX research"
          />
        </Field>
        <Field label="Preferred skills">
          <input {...form.register('preferredSkills')} placeholder="Figma, accessibility" />
        </Field>
        <Field label="Job description" error={form.formState.errors.description?.message}>
          <textarea
            {...form.register('description')}
            rows={7}
            placeholder="Describe the role, team, and expected outcomes"
          />
        </Field>
        <Field label="Responsibilities (one per line)">
          <textarea {...form.register('responsibilities')} rows={4} />
        </Field>
        <Field label="Qualifications (one per line)">
          <textarea {...form.register('qualifications')} rows={4} />
        </Field>
        <Field label="Benefits (one per line)">
          <textarea {...form.register('benefits')} rows={3} />
        </Field>
        <Field label="Listing status">
          <select {...form.register('status')}>
            <option value="draft">Save as draft</option>
            <option value="published">Publish now</option>
          </select>
        </Field>
        <div className="form-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => nav('/recruiter/jobs')}
          >
            Cancel
          </button>
          <button className="button" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save job'}
          </button>
        </div>
      </form>
    </Shell>
  );
}

function CompanyProfile() {
  const { user, refreshUser } = useAuth();
  const form = useForm({
    defaultValues: {
      companyName: user?.companyName ?? '',
      companyWebsite: user?.companyWebsite ?? '',
      companyIndustry: user?.companyIndustry ?? '',
      designation: user?.designation ?? '',
      companyDescription: user?.companyDescription ?? '',
    },
  });
  const save = useMutation({
    mutationFn: (v: Record<string, string>) =>
      api('/auth/me', { method: 'PATCH', body: JSON.stringify(v) }),
    onSuccess: async () => {
      await refreshUser();
      toast.success('Company profile saved');
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Shell>
      <PageHeader
        eyebrow="Recruiter profile"
        title="Company profile"
        description="Details displayed on your published job listings"
      />
      <form className="data-card form-grid" onSubmit={form.handleSubmit((v) => save.mutate(v))}>
        <Field label="Company name">
          <input {...form.register('companyName')} required />
        </Field>
        <Field label="Company website">
          <input type="url" {...form.register('companyWebsite')} placeholder="https://" />
        </Field>
        <Field label="Industry">
          <input {...form.register('companyIndustry')} placeholder="Technology" />
        </Field>
        <Field label="Your title">
          <input {...form.register('designation')} placeholder="Talent Partner" />
        </Field>
        <Field label="Company description">
          <textarea {...form.register('companyDescription')} rows={6} />
        </Field>
        <div className="form-actions">
          <button className="button">Save company profile</button>
        </div>
      </form>
    </Shell>
  );
}

function Applicants() {
  const { id } = useParams();
  const [job, setJob] = useState<Job | null>(null);
  const [stage, setStage] = useState('');
  const [sort, setSort] = useState('date');
  const q = useData<ApiList<Application>>(
    ['applicants', id, stage, sort],
    `/recruiter/jobs/${id}/applications?${stage ? `stage=${encodeURIComponent(stage)}&` : ''}sort=${sort}`,
  );
  useEffect(() => {
    api<Job>(`/jobs/${id}`)
      .then(setJob)
      .catch(() => undefined);
  }, [id]);

  const qc = useQueryClient();
  const move = useMutation({
    mutationFn: ({ applicationId, stage }: { applicationId: string; stage: string }) =>
      api(`/recruiter/applications/${applicationId}/stage`, {
        method: 'PATCH',
        body: JSON.stringify({ stage }),
      }),
    onSuccess: () => {
      toast.success('Candidate stage updated');
      void qc.invalidateQueries({ queryKey: ['applicants'] });
    },
    onError: (e) => toast.error(e.message),
  });

  const options = [
    'Under Review',
    'Shortlisted',
    'Interview Scheduled',
    'Offer Extended',
    'Hired',
    'Rejected',
  ];

  return (
    <Shell>
      <Link className="back-link" to="/recruiter/jobs">
        <ArrowLeft size={14} strokeWidth={1.5} /> Job listings
      </Link>
      <PageHeader
        eyebrow="Applicant tracking"
        title={job?.title ?? 'Applicants'}
        description="Compare match evidence and update hiring stages"
      />

      <div className="filter-bar compact-filter">
        <label>
          <Filter size={16} strokeWidth={1.5} />
          <select value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Filter stage">
            <option value="">All stages</option>
            {['Applied', ...options].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          <SlidersHorizontal size={16} strokeWidth={1.5} />
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort applicants">
            <option value="date">Newest applications</option>
            <option value="match">Highest match score</option>
          </select>
        </label>
      </div>

      <InterviewQuestionGenerator jobId={id ?? ''} />

      {q.isLoading ? (
        <Busy />
      ) : q.error ? (
        <ErrorBox message={q.error.message} />
      ) : q.data?.data.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Skills</th>
                <th>Applied</th>
                <th>Match</th>
                <th>Stage</th>
                <th>Move to</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {q.data.data.map((a) => (
                <tr key={a._id}>
                  <td>
                    <b>{a.candidateId?.fullName ?? 'Candidate'}</b>
                    <small>{a.candidateId?.headline ?? a.candidateId?.location}</small>
                  </td>
                  <td>
                    <div className="skill-chips">
                      {a.candidateId?.skills?.slice(0, 3).map((s) => (
                        <span key={s}>{s}</span>
                      ))}
                    </div>
                  </td>
                  <td>{new Date(a.appliedAt).toLocaleDateString()}</td>
                  <td>
                    <b>{a.matchScore ?? '—'}</b>/100
                  </td>
                  <td>
                    <span
                      className={`stage-pill ${a.currentStage.toLowerCase().replaceAll(' ', '-')}`}
                    >
                      {a.currentStage}
                    </span>
                  </td>
                  <td>
                    <select
                      value=""
                      aria-label={`Move ${a.candidateId?.fullName ?? 'candidate'} stage`}
                      onChange={(e) => {
                        if (e.target.value) {
                          move.mutate({ applicationId: a._id, stage: e.target.value });
                        }
                      }}
                    >
                      <option value="">Choose…</option>
                      {options.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <Link
                      className="icon-button"
                      to={`/recruiter/applications/${a._id}`}
                      title="Review candidate"
                      aria-label="Review candidate"
                    >
                      <Eye size={16} strokeWidth={1.5} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          icon={Users}
          title="No applicants yet"
          body="Applications for this listing will appear here."
        />
      )}
    </Shell>
  );
}

function InterviewQuestionGenerator({ jobId }: { jobId: string }) {
  const [type, setType] = useState('technical');
  const [questions, setQuestions] = useState<
    Array<{ question: string; category: string; rationale: string }>
  >([]);
  const generate = useMutation({
    mutationFn: () =>
      api<{ questions: Array<{ question: string; category: string; rationale: string }> }>(
        `/ai/jobs/${jobId}/interview-questions`,
        { method: 'POST', body: JSON.stringify({ type }) },
      ),
    onSuccess: (data) => {
      setQuestions(data.questions);
      toast.success('Interview questions generated');
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <Card
      title="Interview question prompts"
      action={
        <div className="question-tools">
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Question type">
            <option value="technical">Technical</option>
            <option value="behavioral">Behavioral</option>
            <option value="system-design">System design</option>
            <option value="practical">Practical</option>
          </select>
          <button
            className="secondary-button"
            onClick={() => generate.mutate()}
            disabled={generate.isPending}
          >
            <ListChecks size={16} strokeWidth={1.5} />
            {generate.isPending ? 'Generating…' : 'Generate prompts'}
          </button>
        </div>
      }
    >
      {questions.length ? (
        questions.map((q, index) => (
          <div className="question-item" key={index}>
            <span>{q.category}</span>
            <b>{q.question}</b>
            <small>{q.rationale}</small>
          </div>
        ))
      ) : (
        <p className="muted">
          Generate role-specific interview prompts when an AI provider is configured.
        </p>
      )}
    </Card>
  );
}

function CandidateReview() {
  const { id } = useParams();
  const q = useData<
    Application & {
      notes?: Array<{
        _id: string;
        note: string;
        recruiterId: { fullName: string };
        createdAt: string;
      }>;
    }
  >(['application', id], `/applications/${id}`);

  const [stage, setStage] = useState('');
  const [note, setNote] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [meetingUrl, setMeetingUrl] = useState('');
  const qc = useQueryClient();

  const update = useMutation({
    mutationFn: () =>
      api(`/recruiter/applications/${id}/stage`, {
        method: 'PATCH',
        body: JSON.stringify({ stage }),
      }),
    onSuccess: () => {
      toast.success('Stage updated');
      void qc.invalidateQueries({ queryKey: ['application', id] });
    },
    onError: (e) => toast.error(e.message),
  });

  const addNote = useMutation({
    mutationFn: () =>
      api(`/recruiter/applications/${id}/notes`, {
        method: 'POST',
        body: JSON.stringify({ note }),
      }),
    onSuccess: () => {
      setNote('');
      toast.success('Private note added');
      void qc.invalidateQueries({ queryKey: ['application', id] });
    },
    onError: (e) => toast.error(e.message),
  });

  const schedule = useMutation({
    mutationFn: () =>
      api('/interviews', {
        method: 'POST',
        body: JSON.stringify({
          applicationId: id,
          startAt: new Date(startAt).toISOString(),
          endAt: new Date(endAt).toISOString(),
          timezone,
          interviewType: 'Video',
          meetingUrl: meetingUrl || undefined,
        }),
      }),
    onSuccess: () => {
      toast.success('Interview scheduled and candidate notified');
      void qc.invalidateQueries({ queryKey: ['application', id] });
    },
    onError: (e) => toast.error(e.message),
  });

  if (q.isLoading)
    return (
      <Shell>
        <Busy />
      </Shell>
    );
  if (q.error || !q.data)
    return (
      <Shell>
        <ErrorBox message={q.error?.message ?? 'Application not found'} />
      </Shell>
    );

  const a = q.data;
  const job = typeof a.jobId === 'string' ? null : a.jobId;

  return (
    <Shell>
      <Link
        className="back-link"
        to={job ? `/recruiter/jobs/${job._id}/applicants` : '/recruiter/jobs'}
      >
        <ArrowLeft size={14} strokeWidth={1.5} /> Applicants
      </Link>
      <PageHeader
        eyebrow="Candidate review"
        title={a.candidateId?.fullName ?? 'Candidate'}
        description={`${a.candidateId?.headline ?? 'Candidate profile'} · ${job?.title ?? ''}`}
      />

      <div className="review-grid">
        <div className="stack-cards">
          <Card title="Match evidence">
            <MatchMeter score={a.matchScore} label="Advisory alignment" />
            <p className="body-copy" style={{ marginTop: 12 }}>
              {a.matchExplanation}
            </p>
            <small className="muted">Advisory score based on available profile evidence.</small>
            <div className="score-components">
              {Object.entries(a.scoreBreakdown ?? {})
                .filter(([key]) => !['modelVersion'].includes(key))
                .slice(0, 5)
                .map(([key, value]) => (
                  <div key={key}>
                    <span>{key.replaceAll(/([A-Z])/g, ' $1')}</span>
                    <b>{String(value)}</b>
                  </div>
                ))}
            </div>
          </Card>

          <Card title="Application timeline">
            <div className="timeline">
              {a.statusHistory?.map((h, i) => (
                <div className="timeline-item" key={i}>
                  <span className="timeline-dot" />
                  <b>{h.newStatus}</b>
                  <small>{new Date(h.timestamp).toLocaleString()}</small>
                  {h.explanation && <p>{h.explanation}</p>}
                </div>
              ))}
            </div>
          </Card>

          <Card title="Recruiter notes">
            <p className="muted">Only authorized recruiters can view these notes.</p>
            {a.notes?.map((n) => (
              <div className="note-item" key={n._id}>
                <p>{n.note}</p>
                <small>
                  {n.recruiterId?.fullName} · {new Date(n.createdAt).toLocaleString()}
                </small>
              </div>
            ))}
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="Add a private note"
            />
            <button
              className="secondary-button"
              onClick={() => addNote.mutate()}
              disabled={!note.trim()}
            >
              Add private note
            </button>
          </Card>
        </div>

        <div className="stack-cards">
          <Card title="Candidate profile">
            <p className="muted" style={{ marginTop: 0 }}>
              {a.candidateId?.location || 'Location not specified'}
            </p>
            <div className="skill-chips">
              {a.candidateId?.skills?.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
          </Card>

          <RecruiterResume applicationId={a._id} resume={a.resumeId} />

          <Card title="Hiring stage">
            <span
              className={`stage-pill ${a.currentStage.toLowerCase().replaceAll(' ', '-')}`}
              style={{ marginBottom: 12 }}
            >
              {a.currentStage}
            </span>
            <label className="field">
              <span>New stage</span>
              <select value={stage} onChange={(e) => setStage(e.target.value)}>
                <option value="">Select allowed next stage</option>
                {[
                  'Under Review',
                  'Shortlisted',
                  'Interview Scheduled',
                  'Offer Extended',
                  'Hired',
                  'Rejected',
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <button
              className="button full"
              style={{ marginTop: 12 }}
              onClick={() => update.mutate()}
              disabled={!stage}
            >
              Update stage
            </button>
          </Card>

          <Card title="Schedule interview">
            <div className="form-stack">
              <Field label="Start">
                <input
                  type="datetime-local"
                  value={startAt}
                  onChange={(e) => setStartAt(e.target.value)}
                />
              </Field>
              <Field label="End">
                <input
                  type="datetime-local"
                  value={endAt}
                  onChange={(e) => setEndAt(e.target.value)}
                />
              </Field>
              <Field label="Time zone">
                <input value={timezone} onChange={(e) => setTimezone(e.target.value)} />
              </Field>
              <Field label="Meeting URL">
                <input
                  type="url"
                  value={meetingUrl}
                  onChange={(e) => setMeetingUrl(e.target.value)}
                  placeholder="https://"
                />
              </Field>
              <button
                className="secondary-button full"
                disabled={!startAt || !endAt || !timezone}
                onClick={() => schedule.mutate()}
              >
                <CalendarDays size={16} strokeWidth={1.5} /> Schedule and notify
              </button>
            </div>
          </Card>
        </div>
      </div>
    </Shell>
  );
}

function RecruiterResume({
  applicationId,
  resume,
}: {
  applicationId: string;
  resume?: Application['resumeId'];
}) {
  const download = async () => {
    try {
      const response = await fetch(`/api/v1/recruiter/applications/${applicationId}/resume`, {
        credentials: 'include',
        headers: { Authorization: `Bearer ${getAccessToken()}` },
      });
      const type = response.headers.get('content-type') ?? '';
      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.error?.message ?? 'Resume unavailable');
      }
      if (type.includes('application/json')) {
        const body = (await response.json()) as { data: { url: string } };
        window.open(body.data.url, '_blank', 'noopener,noreferrer');
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = resume?.originalName ?? 'candidate-resume.pdf';
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Resume could not be downloaded');
    }
  };

  const parsed = resume?.parsedData as
    | {
        skills?: Array<{ name: string }>;
        education?: Array<{ degree: string; institution: string }>;
        experience?: Array<{ title: string; company: string }>;
      }
    | undefined;

  return (
    <Card title="Resume evidence">
      <p className="muted">
        Candidate profile details and parsed resume entries are presented separately.
      </p>
      {resume ? (
        <>
          <div className="resume-status">
            <span className={`status-pill ${resume.status}`}>{resume.status}</span>
            <b>{resume.originalName}</b>
          </div>
          <button className="secondary-button" onClick={download}>
            <Download size={14} strokeWidth={1.5} /> Download resume
          </button>
          <h3 className="minor-heading">Extracted skills</h3>
          <div className="skill-chips">
            {parsed?.skills?.map((s) => (
              <span key={s.name}>{s.name}</span>
            ))}
          </div>
          {parsed?.education?.map((item, index) => (
            <p className="muted" key={index}>
              {item.degree} · {item.institution}
            </p>
          ))}
          {parsed?.experience?.map((item, index) => (
            <p className="muted" key={index}>
              {item.title} · {item.company}
            </p>
          ))}
        </>
      ) : (
        <p className="muted">No resume was attached to this application.</p>
      )}
    </Card>
  );
}

function RecruiterInterviews() {
  const q = useData<ApiList<Record<string, unknown>>>(['recruiter-interviews'], '/interviews');
  const qc = useQueryClient();
  const cancel = useMutation({
    mutationFn: (id: string) => api(`/interviews/${id}/cancel`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('Interview cancelled; candidate notified');
      void qc.invalidateQueries({ queryKey: ['recruiter-interviews'] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Shell>
      <PageHeader
        eyebrow="Scheduling"
        title="Interviews"
        description="Upcoming candidate conversations and schedule changes"
      />
      {q.isLoading ? (
        <Busy />
      ) : q.error ? (
        <ErrorBox message={q.error.message} />
      ) : q.data?.data.length ? (
        <div className="data-card compact-list">
          {q.data.data.map((i) => (
            <div className="interview-row" key={String(i._id)}>
              <CalendarDays size={18} strokeWidth={1.5} />
              <div>
                <b>{new Date(String(i.startAt)).toLocaleString()}</b>
                <small>
                  {String(i.interviewType)} · {String(i.timezone)} · {String(i.status)}
                </small>
                {Boolean(i.meetingUrl) && (
                  <a href={String(i.meetingUrl)} target="_blank" rel="noreferrer">
                    Meeting link <ArrowUpRight size={14} strokeWidth={1.5} />
                  </a>
                )}
              </div>
              {i.status === 'scheduled' && (
                <button className="danger-text" onClick={() => cancel.mutate(String(i._id))}>
                  Cancel interview
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <Empty
          icon={CalendarDays}
          title="No interviews scheduled"
          body="Schedule interviews from a candidate review page."
        />
      )}
    </Shell>
  );
}

function RecruiterAnalytics() {
  const overview = useData<Record<string, unknown>>(
    ['analytics-overview'],
    '/recruiter/analytics/overview',
  );
  const funnel = useData<Record<string, unknown>>(
    ['analytics-funnel'],
    '/recruiter/analytics/hiring-funnel',
  );
  const jobs = useData<ApiList<Record<string, unknown>>>(
    ['analytics-jobs'],
    '/recruiter/analytics/jobs',
  );
  const f = funnel.data as
    | {
        shortlistRate: number;
        interviewRate: number;
        offerRate: number;
        timeToHireDays: number | null;
      }
    | undefined;

  return (
    <Shell>
      <PageHeader
        eyebrow="Hiring insights"
        title="Analytics"
        description="Metrics calculated from applications and interviews recorded in HireAI"
      />
      {overview.isLoading ? (
        <Busy />
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              label="Shortlist rate"
              value={`${Math.round((f?.shortlistRate ?? 0) * 100)}%`}
              sub="Applications shortlisted"
            />
            <StatCard
              label="Interview rate"
              value={`${Math.round((f?.interviewRate ?? 0) * 100)}%`}
              sub="Reached interview"
            />
            <StatCard
              label="Offer rate"
              value={`${Math.round((f?.offerRate ?? 0) * 100)}%`}
              sub="Offers extended"
            />
            <StatCard
              label="Time to hire"
              value={f?.timeToHireDays === null ? '—' : `${f?.timeToHireDays} days`}
              sub="Requires hire records"
            />
          </div>

          <div className="dashboard-grid recruiter-charts">
            <Card title="Application activity">
              <Chart
                data={((overview.data?.applicationsOverTime ?? []) as Array<{
                  _id: string;
                  count: number;
                }>).map((r) => ({ date: r._id, count: r.count }))}
                xKey="date"
                dataKey="count"
              />
            </Card>
            <Card title="Stage distribution">
              <RankedStages
                stages={(overview.data?.stages ?? []) as Array<{ _id: string; count: number }>}
              />
            </Card>
          </div>

          <Card title="Performance by job">
            {jobs.data?.data.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Job</th>
                      <th>Status</th>
                      <th>Applications</th>
                      <th>Shortlisted</th>
                      <th>Hired</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jobs.data.data.map((j, i) => (
                      <tr key={String(j.jobId ?? i)}>
                        <td>{String(j.title)}</td>
                        <td>{String(j.status)}</td>
                        <td>{String(j.applications)}</td>
                        <td>{String(j.shortlisted)}</td>
                        <td>{String(j.hired)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty
                icon={ChartNoAxesCombined}
                title="No job activity"
                body="Metrics appear when jobs receive applications."
              />
            )}
          </Card>
        </>
      )}
    </Shell>
  );
}

function RecruiterCandidates() {
  const [qText, setQText] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const q = useData<ApiList<Application>>(
    ['all-candidates', qText],
    '/recruiter/candidates?limit=50&q=' + encodeURIComponent(qText),
  );
  const rows = q.data?.data ?? [];
  const chosen = rows.filter((a) => selected.includes(a._id));

  return (
    <Shell>
      <PageHeader
        eyebrow="Talent pool"
        title="Candidates"
        description="Review and compare candidates who applied to your job listings"
      />

      <div className="filter-bar">
        <label>
          <Search size={16} strokeWidth={1.5} />
          <input
            value={qText}
            onChange={(e) => {
              setQText(e.target.value);
              setSelected([]);
            }}
            placeholder="Search"
          />
        </label>
      </div>

      {q.isLoading ? (
        <Busy />
      ) : q.error ? (
        <ErrorBox message={q.error.message} />
      ) : rows.length ? (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Compare</th>
                  <th>Candidate</th>
                  <th>Applied role</th>
                  <th>Skills</th>
                  <th>Match</th>
                  <th>Stage</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const isSelected = selected.includes(a._id);
                  return (
                    <tr key={a._id} className={isSelected ? 'is-selected' : ''}>
                      <td>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) =>
                            setSelected((current) =>
                              e.target.checked
                                ? [...current.slice(-2), a._id]
                                : current.filter((id) => id !== a._id),
                            )
                          }
                          aria-label={'Compare ' + (a.candidateId?.fullName ?? 'candidate')}
                        />
                      </td>
                      <td>
                        <b>{a.candidateId?.fullName ?? 'Candidate'}</b>
                        <small>{a.candidateId?.headline}</small>
                      </td>
                      <td>{typeof a.jobId === 'string' ? 'Job' : a.jobId.title}</td>
                      <td>
                        <div className="skill-chips">
                          {a.candidateId?.skills?.slice(0, 3).map((skill) => (
                            <span key={skill}>{skill}</span>
                          ))}
                        </div>
                      </td>
                      <td>{a.matchScore ?? '—'}/100</td>
                      <td>
                        <span
                          className={
                            'stage-pill ' + a.currentStage.toLowerCase().replaceAll(' ', '-')
                          }
                        >
                          {a.currentStage}
                        </span>
                      </td>
                      <td>
                        <Link
                          className="icon-button"
                          to={'/recruiter/applications/' + a._id}
                          title="Review candidate"
                          aria-label="Review candidate"
                        >
                          <Eye size={16} strokeWidth={1.5} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {chosen.length > 0 && (
            <Card
              title={`Candidate comparison · ${chosen.length} selected`}
              action={
                <button className="text-link" onClick={() => setSelected([])}>
                  Clear <X size={14} strokeWidth={1.5} />
                </button>
              }
            >
              <div className="comparison-grid">
                {chosen.map((a) => (
                  <div className="comparison-column" key={a._id}>
                    <h3>{a.candidateId?.fullName ?? 'Candidate'}</h3>
                    <small>{typeof a.jobId === 'string' ? 'Job' : a.jobId.title}</small>
                    <div>
                      <span>Headline</span>
                      <b>{a.candidateId?.headline || 'Not provided'}</b>
                    </div>
                    <div>
                      <span>Match score</span>
                      <b>{a.matchScore ?? '—'}/100</b>
                    </div>
                    <div>
                      <span>Stage</span>
                      <b>{a.currentStage}</b>
                    </div>
                    <div>
                      <span>Skills</span>
                      <p>{a.candidateId?.skills?.join(', ') || 'No skills listed'}</p>
                    </div>
                    <Link className="text-link" to={'/recruiter/applications/' + a._id}>
                      Open review <ArrowRight size={14} strokeWidth={1.5} />
                    </Link>
                  </div>
                ))}
              </div>
              <p className="muted" style={{ marginTop: 12 }}>
                Match scores are advisory and summarize available profile evidence.
              </p>
            </Card>
          )}
        </>
      ) : (
        <Empty
          icon={Users}
          title="No candidates yet"
          body="Candidates who apply to your roles will appear here."
        />
      )}
    </Shell>
  );
}

function RecruiterSettings() {
  const { user } = useAuth();
  return (
    <Shell>
      <PageHeader
        eyebrow="Account"
        title="Recruiter settings"
        description="Manage your hiring workspace sessions"
      />
      <div className="settings-grid">
        <Card title="Account">
          <p>
            <b>{user?.fullName}</b>
          </p>
          <p>{user?.email}</p>
          <p className="muted">
            Role-based access is enforced by the server for each recruiter-owned resource.
          </p>
        </Card>
        <Card title="Security">
          <p>Refresh sessions rotate on use and are stored as hashes.</p>
          <button
            className="secondary-button"
            onClick={async () => {
              try {
                await api('/auth/logout-all', { method: 'POST' });
                toast.success('All sessions signed out');
                location.href = '/login';
              } catch (e) {
                toast.error(e instanceof Error ? e.message : 'Could not sign out');
              }
            }}
          >
            <LogOut size={16} strokeWidth={1.5} /> Sign out all sessions
          </button>
        </Card>
      </div>
    </Shell>
  );
}

function CandidateSettings() {
  const { user } = useAuth();
  const exportData = async () => {
    try {
      const [profile, apps, resume] = await Promise.all([
        api<User>('/auth/me'),
        api<ApiList<Application>>('/applications/me'),
        api('/candidates/me/resume').catch(() => null),
      ]);
      const blob = new Blob([JSON.stringify({ profile, applications: apps.data, resume }, null, 2)], {
        type: 'application/json',
      });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'hireai-account-export.json';
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success('Account data exported');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Export failed');
    }
  };

  const deleteAccount = async () => {
    if (
      !window.confirm(
        'Delete your HireAI account, applications, saved jobs, and resume? This cannot be undone.',
      )
    )
      return;
    const password = window.prompt('Enter your password to confirm account deletion:');
    if (!password) return;
    try {
      await api('/auth/me', { method: 'DELETE', body: JSON.stringify({ password }) });
      toast.success('Account deleted');
      location.href = '/';
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Account deletion failed');
    }
  };

  return (
    <Shell>
      <PageHeader
        eyebrow="Account"
        title="Privacy and settings"
        description="Export your application records and manage active sessions"
      />
      <div className="settings-grid">
        <Card title="Your account">
          <p>
            <b>{user?.fullName}</b>
          </p>
          <p>{user?.email}</p>
          <p className="muted">Candidate account</p>
        </Card>
        <Card title="Your data">
          <p>Download a JSON export of your profile, applications, and resume analysis.</p>
          <button className="secondary-button" onClick={exportData}>
            <Download size={16} strokeWidth={1.5} /> Export data
          </button>
        </Card>
        <Card title="Security">
          <p>Revoke all active refresh sessions across every signed-in device.</p>
          <button
            className="secondary-button"
            onClick={async () => {
              await api('/auth/logout-all', { method: 'POST' });
              toast.success('All active sessions revoked');
              location.href = '/login';
            }}
          >
            <LogOut size={16} strokeWidth={1.5} /> Sign out all sessions
          </button>
        </Card>
        <Card title="Delete account">
          <p>
            Permanently removes your candidate profile, resume files, saved jobs, and applications.
          </p>
          <button className="secondary-button danger-button" onClick={deleteAccount}>
            <Trash2 size={16} strokeWidth={1.5} /> Delete account
          </button>
        </Card>
      </div>
    </Shell>
  );
}

function AdminDashboard() {
  const q = useData<Record<string, number>>(['admin-overview'], '/admin/overview');
  return (
    <Shell>
      <PageHeader
        eyebrow="Platform operations"
        title="Admin overview"
        description="Operational counts from persisted platform records"
      />
      {q.isLoading ? (
        <Busy />
      ) : q.error ? (
        <ErrorBox message={q.error.message} />
      ) : (
        <div className="stats-grid">
          <StatCard label="Users" value={q.data?.users ?? 0} />
          <StatCard label="Candidates" value={q.data?.candidates ?? 0} />
          <StatCard label="Recruiters" value={q.data?.recruiters ?? 0} />
          <StatCard label="Open jobs" value={q.data?.activeJobs ?? 0} />
          <StatCard label="Applications" value={q.data?.applications ?? 0} />
          <StatCard label="Failed resume jobs" value={q.data?.failedResumes ?? 0} />
        </div>
      )}
    </Shell>
  );
}

function AdminUsers() {
  const q = useData<ApiList<User>>(['admin-users'], '/admin/users');
  const qc = useQueryClient();
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api(`/admin/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      toast.success('Account status updated');
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Shell>
      <PageHeader
        eyebrow="Platform operations"
        title="User accounts"
        description="Review account status across candidates and recruiters"
      />
      {q.isLoading ? (
        <Busy />
      ) : q.data?.data.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {q.data.data.map((u) => {
                const userId = u.id ?? (u as User & { _id?: string })._id ?? '';
                return (
                <tr key={userId}>
                  <td>{u.fullName}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>
                    <span className={`status-pill ${u.status}`}>{u.status}</span>
                  </td>
                  <td>{u.createdAt ? new Date(String(u.createdAt)).toLocaleDateString() : '—'}</td>
                  <td>
                    <button
                      className="secondary-button"
                      onClick={() =>
                        update.mutate({
                          id: userId,
                          status: u.status === 'active' ? 'suspended' : 'active',
                        })
                      }
                    >
                      {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty icon={Users} title="No accounts" body="User records appear here." />
      )}
    </Shell>
  );
}

function AdminJobs() {
  const q = useData<ApiList<Record<string, unknown>>>(['admin-jobs'], '/admin/jobs');
  const qc = useQueryClient();
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api(`/admin/jobs/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      toast.success('Job status updated');
      void qc.invalidateQueries({ queryKey: ['admin-jobs'] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Shell>
      <PageHeader
        eyebrow="Platform operations"
        title="Job listings"
        description="Moderate platform listings and pause or close reported content"
      />
      {q.isLoading ? (
        <Busy />
      ) : q.data?.data.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Job</th>
                <th>Company</th>
                <th>Recruiter</th>
                <th>Status</th>
                <th>Update</th>
              </tr>
            </thead>
            <tbody>
              {q.data.data.map((j, i) => (
                <tr key={String(j._id ?? i)}>
                  <td>{String(j.title)}</td>
                  <td>{String(j.companyName)}</td>
                  <td>
                    {String((j.recruiterId as { fullName?: string } | undefined)?.fullName ?? '')}
                  </td>
                  <td>
                    <span className={`status-pill ${String(j.status)}`}>{String(j.status)}</span>
                  </td>
                  <td>
                    <select
                      value={String(j.status)}
                      onChange={(e) =>
                        update.mutate({ id: String(j._id), status: e.target.value })
                      }
                    >
                      <option>published</option>
                      <option>paused</option>
                      <option>closed</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty icon={BriefcaseBusiness} title="No job listings" body="Job posts appear here." />
      )}
    </Shell>
  );
}

function AuditLogs() {
  const q = useData<ApiList<Record<string, unknown>>>(['audit-logs'], '/admin/audit-logs');
  return (
    <Shell>
      <PageHeader
        eyebrow="Platform operations"
        title="Audit logs"
        description="Security and workflow events recorded by the API"
      />
      {q.isLoading ? (
        <Busy />
      ) : q.data?.data.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Resource</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {q.data.data.map((row, i) => (
                <tr key={String(row._id ?? i)}>
                  <td>{new Date(String(row.timestamp)).toLocaleString()}</td>
                  <td>{String(row.actorId ?? 'System')}</td>
                  <td>{String(row.action)}</td>
                  <td>
                    {String(row.resourceType)} · {String(row.resourceId ?? '')}
                  </td>
                  <td>{JSON.stringify(row.metadata ?? {})}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty icon={FileText} title="No audit events" body="Security events appear here." />
      )}
    </Shell>
  );
}

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [done, setDone] = useState(false);

  return (
    <div className="auth-screen">
      <header className="auth-nav">
        <Brand />
        <Link to="/login">Back to sign in</Link>
      </header>
      <section className="auth-card">
        <span className="section-kicker">Account recovery</span>
        <h1>Reset password</h1>
        <p>Enter your account email to receive password reset instructions.</p>
        {done ? (
          <div className="form-stack">
            <div className="alert">
              If an account exists and email delivery is configured, reset instructions were sent.
            </div>
            {resetToken && (
              <Link
                className="button full"
                to={`/reset-password?token=${encodeURIComponent(resetToken)}`}
              >
                Continue to reset password
              </Link>
            )}
          </div>
        ) : (
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const response = await api<{ message: string; resetToken?: string }>(
                  '/auth/forgot-password',
                  { method: 'POST', body: JSON.stringify({ email }) },
                );
                setResetToken(response.resetToken ?? '');
                setDone(true);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Request failed');
              }
            }}
          >
            <Field label="Email address">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <button className="button full">Send reset instructions</button>
          </form>
        )}
      </section>
    </div>
  );
}

function ResetPassword() {
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') ?? '');
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const nav = useNavigate();

  return (
    <div className="auth-screen">
      <header className="auth-nav">
        <Brand />
        <Link to="/login">Back to sign in</Link>
      </header>
      <section className="auth-card">
        <span className="section-kicker">Account recovery</span>
        <h1>Set a new password</h1>
        <p>Reset tokens expire after one hour and can be used once.</p>
        {done ? (
          <div className="form-stack">
            <div className="alert">Password updated. Sign in with your new password.</div>
            <button className="button full" onClick={() => nav('/login')}>
              Go to sign in
            </button>
          </div>
        ) : (
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api('/auth/reset-password', {
                  method: 'POST',
                  body: JSON.stringify({ token, password }),
                });
                setDone(true);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Reset failed');
              }
            }}
          >
            <Field label="Reset token">
              <input value={token} onChange={(e) => setToken(e.target.value)} required />
            </Field>
            <Field label="New password">
              <input
                type="password"
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </Field>
            <button className="button full">Update password</button>
          </form>
        )}
      </section>
    </div>
  );
}

function VerifyEmail() {
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') ?? '');
  const [done, setDone] = useState(false);
  const { user } = useAuth();
  const nav = useNavigate();

  return (
    <div className="auth-screen">
      <header className="auth-nav">
        <Brand />
        <Link to="/login">Sign in</Link>
      </header>
      <section className="auth-card">
        <span className="section-kicker">Email verification</span>
        <h1>Verify your email</h1>
        <p>Enter the one-time token sent to your account email.</p>
        {done ? (
          <div className="form-stack">
            <div className="alert">Email verified. Your account is ready.</div>
            <button
              className="button full"
              onClick={() =>
                nav(user?.role === 'recruiter' ? '/recruiter/company' : '/candidate/profile')
              }
            >
              Continue
            </button>
          </div>
        ) : (
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api('/auth/verify-email', {
                  method: 'POST',
                  body: JSON.stringify({ token }),
                });
                setDone(true);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Verification failed');
              }
            }}
          >
            <Field label="Verification token">
              <input value={token} onChange={(e) => setToken(e.target.value)} required />
            </Field>
            <button className="button full">Verify email</button>
          </form>
        )}
      </section>
    </div>
  );
}

function SettingsStub() {
  return (
    <Shell>
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Your account uses rotating refresh sessions and role-scoped access"
      />
      <Empty
        icon={Settings}
        title="Account preferences"
        body="Profile and session controls are available in workspace settings."
      />
    </Shell>
  );
}

function AppRoutes() {
  const { user } = useAuth();
  const fallback = user ? `/${user.role}/dashboard` : '/';
  return (
    <Routes>
      <Route path="/" element={<PublicHome />} />
      <Route path="/jobs" element={<JobsPage />} />
      <Route path="/jobs/:id" element={<JobDetail />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/verify-email" element={<VerifyEmail />} />

      <Route
        path="/candidate/dashboard"
        element={
          <Protected roles={['candidate']}>
            <CandidateDashboard />
          </Protected>
        }
      />
      <Route
        path="/candidate/profile"
        element={
          <Protected roles={['candidate']}>
            <CandidateProfile />
          </Protected>
        }
      />
      <Route
        path="/candidate/resume"
        element={
          <Protected roles={['candidate']}>
            <ResumePage />
          </Protected>
        }
      />
      <Route
        path="/candidate/jobs"
        element={
          <Protected roles={['candidate']}>
            <JobsPage />
          </Protected>
        }
      />
      <Route
        path="/candidate/saved-jobs"
        element={
          <Protected roles={['candidate']}>
            <SavedJobs />
          </Protected>
        }
      />
      <Route
        path="/candidate/applications"
        element={
          <Protected roles={['candidate']}>
            <CandidateApplications />
          </Protected>
        }
      />
      <Route
        path="/candidate/applications/:id"
        element={
          <Protected roles={['candidate']}>
            <ApplicationDetail />
          </Protected>
        }
      />
      <Route
        path="/candidate/interviews"
        element={
          <Protected roles={['candidate']}>
            <CandidateInterviews />
          </Protected>
        }
      />
      <Route
        path="/candidate/notifications"
        element={
          <Protected roles={['candidate']}>
            <Notifications />
          </Protected>
        }
      />
      <Route
        path="/candidate/settings"
        element={
          <Protected roles={['candidate']}>
            <CandidateSettings />
          </Protected>
        }
      />

      <Route
        path="/recruiter/dashboard"
        element={
          <Protected roles={['recruiter']}>
            <RecruiterDashboard />
          </Protected>
        }
      />
      <Route
        path="/recruiter/company"
        element={
          <Protected roles={['recruiter']}>
            <CompanyProfile />
          </Protected>
        }
      />
      <Route
        path="/recruiter/jobs"
        element={
          <Protected roles={['recruiter']}>
            <RecruiterJobs />
          </Protected>
        }
      />
      <Route
        path="/recruiter/jobs/new"
        element={
          <Protected roles={['recruiter']}>
            <JobEditor />
          </Protected>
        }
      />
      <Route
        path="/recruiter/jobs/:id/edit"
        element={
          <Protected roles={['recruiter']}>
            <JobEditor edit />
          </Protected>
        }
      />
      <Route
        path="/recruiter/jobs/:id/applicants"
        element={
          <Protected roles={['recruiter']}>
            <Applicants />
          </Protected>
        }
      />
      <Route
        path="/recruiter/applications/:id"
        element={
          <Protected roles={['recruiter']}>
            <CandidateReview />
          </Protected>
        }
      />
      <Route
        path="/recruiter/candidates"
        element={
          <Protected roles={['recruiter']}>
            <RecruiterCandidates />
          </Protected>
        }
      />
      <Route
        path="/recruiter/interviews"
        element={
          <Protected roles={['recruiter']}>
            <RecruiterInterviews />
          </Protected>
        }
      />
      <Route
        path="/recruiter/analytics"
        element={
          <Protected roles={['recruiter']}>
            <RecruiterAnalytics />
          </Protected>
        }
      />
      <Route
        path="/recruiter/settings"
        element={
          <Protected roles={['recruiter']}>
            <RecruiterSettings />
          </Protected>
        }
      />

      <Route
        path="/admin/dashboard"
        element={
          <Protected roles={['admin']}>
            <AdminDashboard />
          </Protected>
        }
      />
      <Route
        path="/admin/users"
        element={
          <Protected roles={['admin']}>
            <AdminUsers />
          </Protected>
        }
      />
      <Route
        path="/admin/jobs"
        element={
          <Protected roles={['admin']}>
            <AdminJobs />
          </Protected>
        }
      />
      <Route
        path="/admin/audit-logs"
        element={
          <Protected roles={['admin']}>
            <AuditLogs />
          </Protected>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <Protected roles={['admin']}>
            <SettingsStub />
          </Protected>
        }
      />

      <Route path="*" element={<Navigate to={fallback} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>
        <Toaster
          position="top-right"
          theme="dark"
          toastOptions={{
            style: {
              background: '#19191b',
              border: '1px solid rgba(237, 237, 237, 0.14)',
              color: '#ededed',
            },
          }}
        />
        <AppRoutes />
      </AuthProvider>
    </QueryClientProvider>
  );
}
