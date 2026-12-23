import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CustomerPortal from './pages/CustomerPortal';
import Hotels from './pages/Hotels';
import Rooms from './pages/Rooms';
import Reservations from './pages/Reservations';
import Stays from './pages/Stays';
import Bills from './pages/Bills';
import Reports from './pages/Reports';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="spinner-wrap" style={{ minHeight: '100vh' }}>
        <Loader2 size={22} className="spin" /> Loading GrandStay…
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'owner' ? '/' : '/customer'} replace />;
  }
  return children;
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="spinner-wrap" style={{ minHeight: '100vh' }}>
        <Loader2 size={22} className="spin" /> Loading GrandStay…
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to={user.role === 'owner' ? '/' : '/customer'} replace /> : <Login />}
      />

      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={
            <ProtectedRoute allowedRoles={['owner']}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="customer"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <CustomerPortal />
            </ProtectedRoute>
          }
        />
        <Route
          path="hotels"
          element={
            <ProtectedRoute allowedRoles={['owner']}>
              <Hotels />
            </ProtectedRoute>
          }
        />
        <Route
          path="rooms"
          element={
            <ProtectedRoute allowedRoles={['owner']}>
              <Rooms />
            </ProtectedRoute>
          }
        />
        <Route path="reservations" element={<Reservations />} />
        <Route
          path="stays"
          element={
            <ProtectedRoute allowedRoles={['owner']}>
              <Stays />
            </ProtectedRoute>
          }
        />
        <Route path="bills" element={<Bills />} />
        <Route
          path="reports"
          element={
            <ProtectedRoute allowedRoles={['owner']}>
              <Reports />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to={user ? (user.role === 'owner' ? '/' : '/customer') : '/login'} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
