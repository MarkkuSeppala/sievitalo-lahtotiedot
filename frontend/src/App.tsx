import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CustomerList from './pages/CustomerList';
import CreateCustomer from './pages/CreateCustomer';
import CreateRepresentative from './pages/CreateRepresentative';
import FormView from './pages/FormView';
import SubmissionView from './pages/SubmissionView';
import SubmissionList from './pages/SubmissionList';
import { AuthProvider, useAuth } from './context/AuthContext';
import Header from './components/Header';
import BackendWarmupGate from './components/BackendWarmupGate';

function StaffLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return <p className="staff-loading" role="status">Tarkistetaan kirjautumista…</p>;
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  return <div className="staff"><Header /><main><Outlet /></main></div>;
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/form/:token" element={<FormView />} />
      <Route element={<StaffLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/customers" element={<CustomerList />} />
        <Route path="/customers/new" element={<CreateCustomer />} />
        <Route path="/submissions" element={<SubmissionList />} />
        <Route path="/submissions/:id" element={<SubmissionView />} />
        <Route
          path="/representatives/new"
          element={user?.role === 'admin' ? <CreateRepresentative /> : <Navigate to="/dashboard" replace />}
        />
      </Route>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <BackendWarmupGate>
        <BrowserRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true
          }}
        >
          <AppRoutes />
        </BrowserRouter>
      </BackendWarmupGate>
    </AuthProvider>
  );
}

export default App;

