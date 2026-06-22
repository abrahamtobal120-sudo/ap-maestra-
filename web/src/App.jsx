import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { Spinner } from './components/ui';
import Layout from './components/Layout';

import Login from './pages/Login';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Favorites from './pages/Favorites';
import Recents from './pages/Recents';
import Categories from './pages/Categories';
import Profile from './pages/Profile';
import Download from './pages/Download';
import AppViewer from './pages/AppViewer';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminApps from './pages/admin/AdminApps';
import AppForm from './pages/admin/AppForm';
import AdminUsers from './pages/admin/AdminUsers';
import AdminDeployments from './pages/admin/AdminDeployments';
import AdminErrors from './pages/admin/AdminErrors';
import AdminActivity from './pages/admin/AdminActivity';
import AdminSettings from './pages/admin/AdminSettings';

function ProtectedRoute({ children, adminOnly }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="center" style={{ height: '100vh' }}><Spinner label="Cargando Zentrix..." /></div>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (adminOnly && !['super_admin', 'admin'].includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Visor de mini app a pantalla completa */}
      <Route path="/app/:slug" element={<ProtectedRoute><AppViewer /></ProtectedRoute>} />

      {/* App madre */}
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/" element={<Home />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/recents" element={<Recents />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/download" element={<Download />} />
      </Route>

      {/* Panel admin */}
      <Route element={<ProtectedRoute adminOnly><Layout /></ProtectedRoute>}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/apps" element={<AdminApps />} />
        <Route path="/admin/apps/new" element={<AppForm />} />
        <Route path="/admin/apps/:id" element={<AppForm />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/deployments" element={<AdminDeployments />} />
        <Route path="/admin/errors" element={<AdminErrors />} />
        <Route path="/admin/activity" element={<AdminActivity />} />
        <Route path="/admin/settings" element={<AdminSettings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
