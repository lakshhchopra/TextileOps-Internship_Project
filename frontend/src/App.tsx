import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import Analytics from '@/pages/Analytics';
import Production from '@/pages/Production';
import Sales from '@/pages/Sales';
import Inventory from '@/pages/Inventory';
import Quality from '@/pages/Quality';
import Maintenance from '@/pages/Maintenance';
import Downtime from '@/pages/Downtime';
import Machines from '@/pages/Machines';
import Energy from '@/pages/Energy';
import Costs from '@/pages/Costs';
import SupplyChain from '@/pages/SupplyChain';
import Alerts from '@/pages/Alerts';
import AiInsights from '@/pages/AiInsights';
import Reports from '@/pages/Reports';
import DataQuality from '@/pages/DataQuality';
import DataImport from '@/pages/DataImport';
import Settings from '@/pages/Settings';
import AdminOverview from '@/pages/admin/AdminOverview';
import AdminUsers from '@/pages/admin/AdminUsers';
import AdminPlants from '@/pages/admin/AdminPlants';
import AdminMachines from '@/pages/admin/AdminMachines';
import AdminDataSources from '@/pages/admin/AdminDataSources';
import AdminAuditLogs from '@/pages/admin/AdminAuditLogs';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/production" element={<Production />} />
            <Route path="/sales" element={<Sales />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/quality" element={<Quality />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/downtime" element={<Downtime />} />
            <Route path="/machines" element={<Machines />} />
            <Route path="/energy" element={<Energy />} />
            <Route path="/costs" element={<Costs />} />
            <Route path="/supply-chain" element={<SupplyChain />} />
            <Route path="/alerts" element={<Alerts />} />
            <Route path="/ai-insights" element={<AiInsights />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/data-quality" element={<DataQuality />} />
            <Route path="/data-import" element={<DataImport />} />
            <Route path="/settings" element={<Settings />} />

            <Route element={<ProtectedRoute minimumRole="ADMIN" />}>
              <Route path="/admin" element={<AdminOverview />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/plants" element={<AdminPlants />} />
              <Route path="/admin/machines" element={<AdminMachines />} />
              <Route path="/admin/data-sources" element={<AdminDataSources />} />
              <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
