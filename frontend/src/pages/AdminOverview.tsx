import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  CalendarDays,
  Clock3,
  HeartPulse,
  ShieldCheck,
  Users
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import Loading from '../components/Loading';
import api, { extractErrorMessage } from '../services/api';
import type { AdminDashboardStats } from '../types';

export default function AdminOverview() {
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await api.get<AdminDashboardStats>('/admin/dashboard')).data
  });

  if (isLoading) return <Loading label="Loading platform overview..." />;
  if (error || !data) {
    return (
      <main className="page-wrap">
        <div className="notice error">
          {extractErrorMessage(error, 'Could not load platform statistics.')}
        </div>
        <button type="button" className="button button-primary" onClick={() => refetch()}>
          Retry
        </button>
      </main>
    );
  }

  const stats = [
    { label: 'Total users', value: data.users, icon: <Users /> },
    { label: 'Patients', value: data.patients, icon: <HeartPulse /> },
    { label: 'Total doctors', value: data.doctors, icon: <ShieldCheck /> },
    { label: 'Pending doctors', value: data.pendingDoctors, icon: <Clock3 /> },
    { label: 'Appointments', value: data.appointments, icon: <CalendarDays /> }
  ];

  const statusData = [
    { name: 'Pending', count: data.appointmentStatuses?.pending ?? 0 },
    { name: 'Confirmed', count: data.appointmentStatuses?.confirmed ?? 0 },
    { name: 'Completed', count: data.appointmentStatuses?.completed ?? 0 },
    { name: 'Cancelled', count: data.appointmentStatuses?.cancelled ?? 0 },
    { name: 'Rejected', count: data.appointmentStatuses?.rejected ?? 0 }
  ];

  return (
    <main className="page-wrap">
      <div className="dashboard-head">
        <div>
          <div className="eyebrow">Platform overview</div>
          <h1>Admin dashboard</h1>
          <p>Review account growth, pending doctor approvals, and appointment activity.</p>
        </div>
        {data.pendingDoctors > 0 && (
          <Link className="button button-primary" to="/admin/doctors">
            Review {data.pendingDoctors} pending doctor{data.pendingDoctors === 1 ? '' : 's'}{' '}
            <ArrowUpRight size={16} />
          </Link>
        )}
      </div>

      <div className="stats-grid stats-grid-5">
        {stats.map((item) => (
          <div className="stat-card" key={item.label}>
            <span className="stat-icon">{item.icon}</span>
            <span className="stat-label">{item.label}</span>
            <b>{item.value}</b>
          </div>
        ))}
      </div>

      <div className="admin-charts-grid">
        <section className="content-card admin-chart">
          <h2>Platform accounts & visits</h2>
          <p className="section-sub">Active accounts and total appointments</p>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[
                  { name: 'Patients', count: data.patients },
                  { name: 'Doctors', count: data.doctors },
                  { name: 'Pending Dr.', count: data.pendingDoctors },
                  { name: 'Appointments', count: data.appointments }
                ]}
                margin={{ top: 16, right: 16, left: -20, bottom: 0 }}
              >
                <CartesianGrid stroke="#E5E7EB" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#B91C1C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="content-card admin-chart">
          <h2>Appointment statuses</h2>
          <p className="section-sub">Breakdown across all consultation records</p>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData} margin={{ top: 16, right: 16, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#E5E7EB" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#991B1B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="admin-links">
        <Link to="/admin/users">
          Manage users <ArrowUpRight />
        </Link>
        <Link to="/admin/doctors">
          Review and manage doctors <ArrowUpRight />
        </Link>
        <Link to="/admin/appointments">
          All appointments <ArrowUpRight />
        </Link>
      </div>
    </main>
  );
}
