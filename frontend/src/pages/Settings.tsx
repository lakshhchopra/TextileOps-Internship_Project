import { Settings as SettingsIcon } from 'lucide-react';
import { useThemeStore } from '@/store/themeStore';
import { useAuthStore } from '@/store/authStore';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

export default function Settings() {
  const { theme, setTheme } = useThemeStore();
  const user = useAuthStore((s) => s.user);

  return (
    <div className="max-w-xl">
      <div className="mb-4 flex items-center gap-2"><SettingsIcon className="h-5 w-5 text-brand-600" /><h1 className="text-xl font-bold text-slate-900 dark:text-white">Settings</h1></div>

      <Card className="mb-5">
        <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-xs text-slate-400">Name</dt><dd className="font-medium text-slate-700 dark:text-slate-200">{user?.fullName}</dd></div>
          <div><dt className="text-xs text-slate-400">Email</dt><dd className="font-medium text-slate-700 dark:text-slate-200">{user?.email}</dd></div>
          <div><dt className="text-xs text-slate-400">Role</dt><dd className="font-medium text-slate-700 dark:text-slate-200">{user?.role}</dd></div>
        </dl>
      </Card>

      <Card>
        <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
        <div className="flex gap-2">
          {(['light', 'dark', 'system'] as const).map((t) => (
            <button key={t} onClick={() => setTheme(t)} className={cn('rounded-lg border px-4 py-2 text-sm capitalize', theme === t ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300')}>
              {t}
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
