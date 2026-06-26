import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Boxes, Gauge, Loader2, Mail, Lock, ArrowRight } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { LogoLockup, LogoMark } from '@/components/Logo';
import { cn } from '@/lib/utils';

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });
type FormValues = z.infer<typeof schema>;

const DEMO_ACCOUNTS = [
  { role: 'SUPER_ADMIN', email: 'superadmin@textileops.demo' },
  { role: 'ADMIN', email: 'admin@textileops.demo' },
  { role: 'ANALYST', email: 'analyst@textileops.demo' },
  { role: 'MANAGER', email: 'manager@textileops.demo' },
  { role: 'OPERATOR', email: 'operator@textileops.demo' },
  { role: 'VIEWER', email: 'viewer@textileops.demo' },
];
const DEMO_PASSWORD = 'Demo@12345';

const STATS = [
  { value: '10 yrs', label: 'Operational history' },
  { value: '400K+', label: 'Synthetic records' },
  { value: '25+', label: 'Live charts' },
  { value: '6', label: 'Role-based views' },
];

export default function Login() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeDemo, setActiveDemo] = useState<string | null>(null);
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setError(null);
    setLoading(true);
    try {
      const res = await api.post('/auth/login', values);
      setSession(res.data.token, res.data.user);
      navigate('/');
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(email: string) {
    setValue('email', email, { shouldValidate: true });
    setValue('password', DEMO_PASSWORD, { shouldValidate: true });
    setActiveDemo(email);
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,480px)_1fr]">
      {/* Form side */}
      <div className="relative flex items-center justify-center bg-white px-6 py-12 dark:bg-slate-950">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-50 blur-3xl dark:bg-brand-500/5" />
        </div>
        <motion.div
          initial="hidden" animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}
          className="relative w-full max-w-sm"
        >
          <motion.div variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }} className="mb-9">
            <LogoLockup />
          </motion.div>

          <motion.div variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}>
            <h1 className="font-display text-[1.7rem] font-bold text-slate-900 dark:text-white">Welcome back</h1>
            <p className="mt-1.5 text-[13px] text-slate-500 dark:text-slate-400">Sign in to view operational intelligence across your plants.</p>
          </motion.div>

          <motion.form
            variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
            onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4"
          >
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  {...register('email')}
                  type="email"
                  className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15 dark:border-slate-700 dark:text-white"
                  placeholder="you@textileops.demo"
                />
              </div>
              {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  {...register('password')}
                  type="password"
                  className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15 dark:border-slate-700 dark:text-white"
                  placeholder="••••••••"
                />
              </div>
              {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
            </div>
            {error && (
              <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">
                {error}
              </motion.p>
            )}
            <Button type="submit" disabled={loading} className="w-full shadow-glow">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              Sign in
            </Button>
          </motion.form>

          <motion.div variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }} className="mt-8">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Demo accounts</span>
              <span className="text-[11px] text-slate-400">pwd: <code className="rounded bg-slate-100 px-1 py-0.5 font-mono dark:bg-slate-800">{DEMO_PASSWORD}</code></span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {DEMO_ACCOUNTS.map((d) => (
                <button
                  key={d.email} type="button" onClick={() => fillDemo(d.email)}
                  className={cn(
                    'rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition-colors',
                    activeDemo === d.email
                      ? 'border-brand-400 bg-brand-50 text-brand-700 dark:border-brand-600 dark:bg-brand-500/10 dark:text-brand-300'
                      : 'border-slate-200 text-slate-600 hover:border-brand-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/50',
                  )}
                >
                  {d.role.replace('_', ' ')}
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Hero side */}
      <div className="relative hidden items-center justify-center overflow-hidden bg-gradient-to-br from-brand-950 via-brand-800 to-brand-600 lg:flex">
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-black/20 blur-3xl" />

        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} className="relative z-10 max-w-md px-10 text-white">
          <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm ring-1 ring-white/20">
            <LogoMark className="h-8 w-8" />
          </div>
          <h2 className="font-display text-[2.1rem] font-bold leading-[1.15]">Operational Efficiency, Quantified.</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-white/75">
            Real-time production, quality, maintenance, and cost intelligence across the plant
            network — powered by a deterministic analytics and AI insights engine that works
            fully offline.
          </p>

          <div className="mt-9 grid grid-cols-2 gap-5">
            {STATS.map((s) => (
              <div key={s.label}>
                <div className="font-display text-2xl font-bold">{s.value}</div>
                <div className="text-[13px] text-white/60">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="mt-9 flex flex-wrap gap-2">
            {[
              { icon: Gauge, label: 'OEE & efficiency' },
              { icon: Activity, label: 'Anomaly detection' },
              { icon: Boxes, label: 'Supply chain' },
            ].map((f) => (
              <div key={f.label} className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium backdrop-blur-sm ring-1 ring-white/10">
                <f.icon className="h-3.5 w-3.5" /> {f.label}
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
