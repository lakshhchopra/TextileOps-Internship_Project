import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Users, Plus } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { DataTable } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatDate } from '@/lib/utils';

const ROLES = ['SUPER_ADMIN', 'ADMIN', 'ANALYST', 'MANAGER', 'OPERATOR', 'VIEWER'];

export default function AdminUsers() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['admin-users'], queryFn: async () => (await api.get('/admin/users', { params: { pageSize: 100 } })).data });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', fullName: '', role: 'VIEWER' });
  const [error, setError] = useState<string | null>(null);

  async function createUser() {
    setError(null);
    try {
      await api.post('/admin/users', form);
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      setShowForm(false);
      setForm({ email: '', password: '', fullName: '', role: 'VIEWER' });
    } catch (e) {
      setError(apiErrorMessage(e));
    }
  }

  async function toggleActive(id: string, isActive: boolean) {
    await api.patch(`/admin/users/${id}`, { isActive: !isActive });
    qc.invalidateQueries({ queryKey: ['admin-users'] });
  }

  async function changeRole(id: string, role: string) {
    await api.patch(`/admin/users/${id}`, { role });
    qc.invalidateQueries({ queryKey: ['admin-users'] });
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2"><Users className="h-5 w-5 text-brand-600" /><h1 className="text-xl font-bold text-slate-900 dark:text-white">Users</h1></div>
        <Button size="sm" onClick={() => setShowForm((v) => !v)}><Plus className="h-4 w-4" /> New User</Button>
      </div>

      {showForm && (
        <Card className="mb-5">
          <div className="grid gap-3 sm:grid-cols-4">
            <input placeholder="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
            <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
            <input placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
          <Button size="sm" className="mt-3" onClick={createUser}>Create</Button>
        </Card>
      )}

      {data && (
        <DataTable
          rows={data.data}
          columns={[
            { key: 'name', header: 'Name', render: (r: any) => <span className="font-medium">{r.fullName}</span> },
            { key: 'email', header: 'Email', render: (r: any) => r.email },
            { key: 'role', header: 'Role', render: (r: any) => (
              <select value={r.role} onChange={(e) => changeRole(r.id, e.target.value)} className="rounded border border-slate-200 bg-transparent px-1.5 py-0.5 text-xs dark:border-slate-700">
                {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
              </select>
            ) },
            { key: 'status', header: 'Status', render: (r: any) => <Badge variant={r.isActive ? 'success' : 'default'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
            { key: 'lastLogin', header: 'Last Login', render: (r: any) => formatDate(r.lastLoginAt) },
            { key: 'actions', header: 'Actions', align: 'right', render: (r: any) => <Button size="sm" variant="secondary" onClick={() => toggleActive(r.id, r.isActive)}>{r.isActive ? 'Deactivate' : 'Activate'}</Button> },
          ]}
        />
      )}
    </div>
  );
}
