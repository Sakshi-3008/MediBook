import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Link, Outlet, Route, Routes } from 'react-router-dom';
import Loading from './components/Loading';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import AdminOverview from './pages/AdminOverview';
import {
  AdminTable,
  AppointmentsPage,
  AuthPage,
  AvailabilityPage,
  Dashboard,
  DoctorProfile,
  FindDoctors,
  Home,
  ManageProfile
} from './pages/Pages';
import { DoctorPhotoPage, PatientProfile } from './pages/ProfilePages';
import './styles/global.css';
import './styles/extras.css';

function PublicLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
    </>
  );
}

function Routed() {
  const { loading } = useAuth();
  if (loading) return <Loading label="Restoring session..." />;

  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/doctors" element={<FindDoctors />} />
        <Route path="/doctors/:id" element={<DoctorProfile />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />

        <Route element={<ProtectedRoute roles={['patient']} />}>
          <Route path="/patient" element={<Dashboard />} />
          <Route path="/appointments" element={<AppointmentsPage />} />
          <Route path="/profile" element={<PatientProfile />} />
        </Route>

        <Route element={<ProtectedRoute roles={['doctor']} />}>
          <Route path="/doctor" element={<Dashboard />} />
          <Route path="/doctor/appointments" element={<AppointmentsPage />} />
          <Route path="/manage-profile" element={<ManageProfile />} />
          <Route path="/manage-profile/photo" element={<DoctorPhotoPage />} />
          <Route path="/manage-availability" element={<AvailabilityPage />} />
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/admin" element={<AdminOverview />} />
          <Route path="/admin/users" element={<AdminTable kind="users" />} />
          <Route path="/admin/doctors" element={<AdminTable kind="doctors" />} />
          <Route path="/admin/appointments" element={<AdminTable kind="appointments" />} />
        </Route>

        <Route
          path="*"
          element={
            <main className="page-wrap not-found">
              <span>404</span>
              <h1>Page not found</h1>
              <Link className="button button-primary" to="/">
                Go home
              </Link>
            </main>
          }
        />
      </Route>
    </Routes>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false
    }
  }
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routed />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
