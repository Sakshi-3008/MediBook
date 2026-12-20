import { zodResolver } from '@hookform/resolvers/zod';
import * as Dialog from '@radix-ui/react-dialog';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock3,
  Eye,
  HeartPulse,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  UploadCloud,
  Users
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import AppointmentList from '../components/AppointmentList';
import DoctorCard from '../components/DoctorCard';
import Loading, { SkeletonCards } from '../components/Loading';
import { useAuth } from '../context/AuthContext';
import api, { assetUrl, clinicNowParts, extractErrorMessage } from '../services/api';
import type {
  Appointment,
  AppointmentStatus,
  AvailabilitySlot,
  Doctor,
  User
} from '../types';

const specialties = [
  'Cardiology',
  'Dermatology',
  'Pediatrics',
  'Neurology',
  'Orthopedics',
  'General Physician'
];

export function Home() {
  const [search, setSearch] = useState('');
  const [specialization, setSpecialization] = useState('');
  const { data: featured = [], isLoading } = useQuery({
    queryKey: ['featured-doctors'],
    queryFn: async () => (await api.get<{ doctors: Doctor[] }>('/doctors?limit=3')).data.doctors
  });

  const searchQuery = new URLSearchParams();
  if (search.trim()) searchQuery.set('search', search.trim());
  if (specialization) searchQuery.set('specialization', specialization);
  const searchHref = searchQuery.toString() ? `/doctors?${searchQuery.toString()}` : '/doctors';

  return (
    <>
      <div className="hero-surface">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-dot" /> Healthcare appointment platform
            </div>
            <h1>
              Your health,
              <br />
              <em>our priority.</em>
            </h1>
            <p className="hero-sub">
              Search verified specialists, view real-time open slots, and manage your medical
              appointments in one place.
            </p>
            <div className="hero-search">
              <label>
                <Search size={19} />
                <input
                  placeholder="Doctor name"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              <label className="specialty-select">
                <HeartPulse size={18} />
                <select
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  aria-label="Specialization"
                >
                  <option value="">Specialization</option>
                  {specialties.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <Link to={searchHref} className="button button-primary search-btn">
                Find a doctor <ArrowRight size={17} />
              </Link>
            </div>
          </div>

          <div className="hero-summary-panel">
            <div className="hero-summary-header">
              <b>How MediBook works</b>
              <span>Verified care</span>
            </div>
            <div className="hero-pillar">
              <span className="hero-pillar-icon">
                <ShieldCheck size={18} />
              </span>
              <div>
                <b>Admin-approved physicians</b>
                <small>Only reviewed and active doctor profiles appear in patient search.</small>
              </div>
            </div>
            <div className="hero-pillar">
              <span className="hero-pillar-icon">
                <CalendarDays size={18} />
              </span>
              <div>
                <b>Live slot availability</b>
                <small>Choose from open future appointment windows set directly by doctors.</small>
              </div>
            </div>
            <div className="hero-pillar">
              <span className="hero-pillar-icon">
                <Clock3 size={18} />
              </span>
              <div>
                <b>Transparent visit status</b>
                <small>Track pending, confirmed, completed, and cancelled visits anytime.</small>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className="section" id="specialties">
        <div className="section-head">
          <div>
            <div className="eyebrow">Care across specialties</div>
            <h2>Explore our specialties</h2>
          </div>
          <Link className="inline-link" to="/doctors">
            All specialties <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="specialty-grid">
          {specialties.map((item) => (
            <Link
              key={item}
              className="specialty-tile"
              to={`/doctors?specialization=${encodeURIComponent(item)}`}
            >
              <span className="specialty-icon">
                <HeartPulse size={20} />
              </span>
              <span>
                <b>{item}</b>
                <small>Browse verified specialists</small>
              </span>
              <ArrowUpRight size={17} />
            </Link>
          ))}
        </div>
      </section>

      <section className="section doctors-section">
        <div className="section-head">
          <div>
            <div className="eyebrow">Verified directory</div>
            <h2>Featured doctors</h2>
            <p className="section-sub">Approved specialists currently accepting appointments.</p>
          </div>
          <Link className="inline-link" to="/doctors">
            View all doctors <ArrowUpRight size={17} />
          </Link>
        </div>
        {isLoading ? (
          <SkeletonCards count={3} />
        ) : featured.length ? (
          <div className="doctor-grid">
            {featured.map((doc) => (
              <DoctorCard key={doc._id} doctor={doc} />
            ))}
          </div>
        ) : (
          <div className="empty-panel">
            Approved doctors will appear here once their profiles are verified.
          </div>
        )}
      </section>

      <section className="how-section" id="how">
        <div className="how-intro">
          <div className="eyebrow">Simple scheduling</div>
          <h2>Book your consultation in three steps.</h2>
          <p>
            Find an approved specialist, select a convenient slot, and track your visit status
            from your dashboard.
          </p>
          <Link className="button button-primary" to="/doctors">
            Find your doctor <ArrowRight size={17} />
          </Link>
        </div>
        <div className="how-steps">
          {[
            ['01', 'Find your specialist', 'Filter doctors by specialty, experience, and fee.'],
            ['02', 'Pick an open slot', 'Reserve an available future time slot instantly.'],
            ['03', 'Manage your visit', 'Track confirmation status or cancel eligible visits.']
          ].map(([num, heading, body]) => (
            <div className="how-step" key={num}>
              <span>{num}</span>
              <div>
                <h3>{heading}</h3>
                <p>{body}</p>
              </div>
              <ArrowUpRight size={17} />
            </div>
          ))}
        </div>
      </section>

      <footer className="footer" id="contact">
        <div>
          <Link className="brand" to="/">
            Medi<span>Book</span>
          </Link>
          <p>Reliable appointment scheduling for patients, doctors, and clinic teams.</p>
        </div>
        <div>
          <b>Explore</b>
          <Link to="/doctors">Find a doctor</Link>
          <a href="/#how">How it works</a>
        </div>
        <div>
          <b>Support</b>
          <a href="mailto:hello@medibook.health">hello@medibook.health</a>
          <span>Mon–Sat, 9am–6pm</span>
        </div>
        <div className="footer-bottom">
          © 2026 MediBook. Healthcare scheduling platform.{' '}
          <span>Privacy&nbsp;&nbsp; Terms</span>
        </div>
      </footer>
    </>
  );
}

export function FindDoctors() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [specialization, setSpecialization] = useState(searchParams.get('specialization') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'experience');
  const [minExperience, setMinExperience] = useState(searchParams.get('minExperience') || '');
  const [maxFee, setMaxFee] = useState(searchParams.get('maxFee') || '');
  const [page, setPage] = useState(Math.max(1, Number(searchParams.get('page') || 1) || 1));

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Sync state when URL search params change externally (e.g. clicking specialty links or browser Back)
  useEffect(() => {
    setSearchInput(searchParams.get('search') || '');
    setSpecialization(searchParams.get('specialization') || '');
    setSort(searchParams.get('sort') || 'experience');
    setMinExperience(searchParams.get('minExperience') || '');
    setMaxFee(searchParams.get('maxFee') || '');
    setPage(Math.max(1, Number(searchParams.get('page') || 1) || 1));
  }, [searchParams]);

  const updateUrlParams = useCallback(
    (overrides: Record<string, string | number>) => {
      const next = {
        search: searchInput.trim(),
        specialization,
        sort,
        minExperience,
        maxFee,
        page,
        ...overrides
      };
      const params = new URLSearchParams();
      if (next.search) params.set('search', String(next.search));
      if (next.specialization) params.set('specialization', String(next.specialization));
      if (next.sort && next.sort !== 'experience') params.set('sort', String(next.sort));
      if (next.minExperience !== '') params.set('minExperience', String(next.minExperience));
      if (next.maxFee !== '') params.set('maxFee', String(next.maxFee));
      if (Number(next.page) > 1) params.set('page', String(next.page));
      setSearchParams(params, { replace: true });
    },
    [maxFee, minExperience, page, searchInput, setSearchParams, sort, specialization]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError('');
      api
        .get<{ doctors: Doctor[]; total: number; page: number; pages: number }>('/doctors', {
          signal: controller.signal,
          params: {
            search: searchInput.trim() || undefined,
            specialization: specialization || undefined,
            sort,
            minExperience: minExperience !== '' ? minExperience : undefined,
            maxFee: maxFee !== '' ? maxFee : undefined,
            page,
            limit: 12
          }
        })
        .then((res) => {
          setDoctors(res.data.doctors || []);
          setTotal(res.data.total ?? 0);
          setPages(res.data.pages ?? 1);
        })
        .catch((err) => {
          if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
          setError(
            extractErrorMessage(err, 'Could not load doctors. Check that the API is running.')
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        });
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchInput, specialization, sort, minExperience, maxFee, page, reloadKey]);

  const hasFilters = Boolean(
    searchInput || specialization || minExperience || maxFee || sort !== 'experience'
  );

  function clearFilters() {
    setSearchInput('');
    setSpecialization('');
    setSort('experience');
    setMinExperience('');
    setMaxFee('');
    setPage(1);
    setSearchParams({}, { replace: true });
  }

  return (
    <main className="page-wrap">
      <div className="page-heading">
        <div className="eyebrow">Your care starts here</div>
        <h1>Find the right doctor</h1>
        <p>Explore verified specialists and book an appointment time that works for you.</p>
      </div>

      <div className="filter-bar">
        <label className="filter-search">
          <Search size={18} />
          <input
            placeholder="Search by doctor name"
            value={searchInput}
            onChange={(e) => {
              const val = e.target.value;
              setSearchInput(val);
              setPage(1);
              updateUrlParams({ search: val.trim(), page: 1 });
            }}
          />
        </label>
        <select
          value={specialization}
          aria-label="Filter by specialization"
          onChange={(e) => {
            const val = e.target.value;
            setSpecialization(val);
            setPage(1);
            updateUrlParams({ specialization: val, page: 1 });
          }}
        >
          <option value="">All specialties</option>
          {specialties.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          value={sort}
          aria-label="Sort doctors"
          onChange={(e) => {
            const val = e.target.value;
            setSort(val);
            setPage(1);
            updateUrlParams({ sort: val, page: 1 });
          }}
        >
          <option value="experience">Most experienced</option>
          <option value="fee">Lowest fee</option>
        </select>
        <input
          className="filter-number"
          type="number"
          min="0"
          max="80"
          aria-label="Minimum years of experience"
          placeholder="Min years"
          value={minExperience}
          onChange={(e) => {
            const val = e.target.value;
            setMinExperience(val);
            setPage(1);
            updateUrlParams({ minExperience: val, page: 1 });
          }}
        />
        <input
          className="filter-number"
          type="number"
          min="0"
          aria-label="Maximum consultation fee"
          placeholder="Max fee ₹"
          value={maxFee}
          onChange={(e) => {
            const val = e.target.value;
            setMaxFee(val);
            setPage(1);
            updateUrlParams({ maxFee: val, page: 1 });
          }}
        />
        {hasFilters && (
          <button type="button" className="button button-light small" onClick={clearFilters}>
            Clear
          </button>
        )}
      </div>

      {!loading && !error && (
        <p className="results-summary">
          Showing {doctors.length} of {total} approved doctor{total === 1 ? '' : 's'}
        </p>
      )}

      {loading ? (
        <SkeletonCards count={6} />
      ) : error ? (
        <div className="empty-panel">
          <div className="notice error">{error}</div>
          <button
            type="button"
            className="button button-primary"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Try again
          </button>
        </div>
      ) : doctors.length ? (
        <>
          <div className="doctor-grid">
            {doctors.map((doc) => (
              <DoctorCard key={doc._id} doctor={doc} />
            ))}
          </div>
          {pages > 1 && (
            <div className="pagination-bar">
              <button
                type="button"
                className="button button-light small"
                disabled={page <= 1}
                onClick={() => {
                  const nextPage = Math.max(1, page - 1);
                  setPage(nextPage);
                  updateUrlParams({ page: nextPage });
                }}
              >
                Previous
              </button>
              <span>
                Page {page} of {pages}
              </span>
              <button
                type="button"
                className="button button-light small"
                disabled={page >= pages}
                onClick={() => {
                  const nextPage = Math.min(pages, page + 1);
                  setPage(nextPage);
                  updateUrlParams({ page: nextPage });
                }}
              >
                Next
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="empty-panel">
          <span className="empty-icon">
            <Search />
          </span>
          <h3>No doctors match your filters</h3>
          <p>Try clearing filters or searching by another specialty or name.</p>
          {hasFilters && (
            <button type="button" className="button button-primary" onClick={clearFilters}>
              Reset filters
            </button>
          )}
        </div>
      )}
    </main>
  );
}

export function DoctorProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const nav = useNavigate();

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadDoctor = useCallback(async () => {
    if (!id) return;
    try {
      const { data } = await api.get<{ doctor: Doctor; availability: AvailabilitySlot[] }>(
        `/doctors/${id}`
      );
      setDoctor(data.doctor);
      const slots = data.availability || [];
      setAvailability(slots);
      setSelectedDate((current) => {
        if (current && slots.some((s) => s.date === current)) return current;
        return slots[0]?.date || '';
      });
      setLoadError('');
    } catch (error) {
      setLoadError(extractErrorMessage(error, 'Doctor not found'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    loadDoctor();
  }, [loadDoctor]);

  const groupedDates = useMemo(() => {
    const map = new Map<string, AvailabilitySlot[]>();
    for (const slot of availability) {
      const list = map.get(slot.date) || [];
      list.push(slot);
      map.set(slot.date, list);
    }
    return Array.from(map.entries());
  }, [availability]);

  const slotsForDate = useMemo(() => {
    if (!selectedDate) return [];
    return availability.filter((slot) => slot.date === selectedDate);
  }, [availability, selectedDate]);

  async function handleBook() {
    setNotice(null);
    if (!user) {
      nav('/login');
      return;
    }
    if (user.role !== 'patient') {
      setNotice({ type: 'error', text: 'Please sign in with a patient account to book.' });
      return;
    }
    if (!selectedSlotId) {
      setNotice({ type: 'error', text: 'Please select an available time slot.' });
      return;
    }

    setBusy(true);
    try {
      await api.post('/appointments', { availabilityId: selectedSlotId, reason });
      setSelectedSlotId('');
      setReason('');
      await loadDoctor();
      queryClient.invalidateQueries({ queryKey: ['featured-doctors'] });
      setNotice({
        type: 'success',
        text: 'Appointment requested successfully. Track its status from My Appointments.'
      });
    } catch (error) {
      setNotice({
        type: 'error',
        text: extractErrorMessage(error, 'Could not book this appointment slot.')
      });
      await loadDoctor();
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Loading label="Loading doctor profile..." />;
  if (loadError || !doctor) {
    return (
      <main className="page-wrap">
        <Link to="/doctors" className="back-link">
          ← Back to doctors
        </Link>
        <div className="notice error">{loadError || 'Doctor not found'}</div>
      </main>
    );
  }

  const doctorName = doctor.userId?.name || 'Doctor';
  const photo = doctor.profileImage || doctor.userId?.profileImage;
  const initials = doctorName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <main className="page-wrap profile-page">
      <Link to="/doctors" className="back-link">
        ← Back to doctors
      </Link>
      <div className="profile-layout">
        <section className="profile-main">
          <div className="profile-card">
            <div className="profile-photo">
              {photo ? <img src={assetUrl(photo)} alt={`Dr. ${doctorName}`} /> : initials || 'DR'}
            </div>
            <div>
              <span className="specialty-pill">{doctor.specialization}</span>
              <h1>Dr. {doctorName}</h1>
              <p>
                {doctor.qualification} · {doctor.experience} years of experience
              </p>
              <div className="profile-meta">
                <span>
                  <CalendarDays size={15} /> {availability.length} open slot
                  {availability.length === 1 ? '' : 's'}
                </span>
                {doctor.clinicAddress && (
                  <span>
                    <MapPin size={15} /> {doctor.clinicAddress}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="content-card">
            <h2>About Dr. {doctorName.split(' ')[0]}</h2>
            <p>
              {doctor.bio ||
                `Dr. ${doctorName} is an experienced ${doctor.specialization.toLowerCase()} specialist committed to thoughtful, patient-focused care.`}
            </p>
          </div>

          {doctor.clinicAddress && (
            <div className="content-card">
              <h2>Clinic location</h2>
              <p className="clinic-address-row">
                <MapPin size={16} /> {doctor.clinicAddress}
              </p>
            </div>
          )}
        </section>

        <aside className="booking-card">
          <div className="booking-price">
            <span>Consultation fee</span>
            <b>₹{doctor.consultationFee}</b>
          </div>
          <h2>Book an appointment</h2>
          <p>1. Choose an available date, then 2. Pick a time slot.</p>

          {groupedDates.length ? (
            <>
              <div className="date-pill-row" role="tablist" aria-label="Available dates">
                {groupedDates.map(([date, list]) => {
                  const formatted = new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short'
                  });
                  return (
                    <button
                      type="button"
                      key={date}
                      className={`date-pill ${selectedDate === date ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedDate(date);
                        setSelectedSlotId('');
                      }}
                    >
                      <span>{formatted}</span>
                      <small>{list.length} open</small>
                    </button>
                  );
                })}
              </div>

              <div className="slot-list">
                {slotsForDate.map((item) => (
                  <button
                    type="button"
                    className={selectedSlotId === item._id ? 'slot selected' : 'slot'}
                    key={item._id}
                    onClick={() => setSelectedSlotId(item._id)}
                  >
                    <Clock3 size={17} />
                    <span>
                      <b>
                        {item.startTime} – {item.endTime}
                      </b>
                      <small>{item.slotDuration} minutes</small>
                    </span>
                    <span className="slot-check">
                      {selectedSlotId === item._id ? <Check size={16} /> : null}
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="notice">No open slots right now. Please check back soon.</div>
          )}

          <label className="field-label">
            Reason for visit
            <textarea
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Briefly describe your symptoms or consultation purpose"
            />
          </label>

          {!user ? (
            <Link className="button button-primary full-width" to="/login">
              Sign in as patient to book <ArrowRight size={16} />
            </Link>
          ) : user.role !== 'patient' ? (
            <div className="notice error">
              Signed in as {user.role}. Please sign in with a patient account to book appointments.
            </div>
          ) : (
            <button
              type="button"
              className="button button-primary full-width"
              disabled={!selectedSlotId || busy}
              onClick={handleBook}
            >
              {busy ? 'Booking appointment...' : 'Confirm appointment'}{' '}
              <ArrowRight size={16} />
            </button>
          )}

          {notice && (
            <div className={`notice ${notice.type === 'error' ? 'error' : 'success'}`}>
              {notice.text}
              {notice.type === 'success' && (
                <div className="notice-link">
                  <Link to="/appointments">View my appointments →</Link>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password')
});

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name must be 100 characters or fewer'),
    phone: z
      .string()
      .trim()
      .min(7, 'Enter your phone number')
      .max(20, 'Phone number is too long')
      .refine(
        (val) => /^[+\d\s()-]{7,20}$/.test(val) && (val.match(/\d/g) || []).length >= 7,
        'Enter a valid phone number (7–15 digits)'
      ),
    role: z.enum(['patient', 'doctor']),
    email: z.string().trim().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password is too long')
      .refine((val) => val.trim().length > 0, 'Password cannot be only spaces'),
    confirmPassword: z.string().min(1, 'Confirm your password')
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword']
  });

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isLogin = mode === 'login';
  const { user, login, register } = useAuth();
  const nav = useNavigate();

  const [apiError, setApiError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' }
  });

  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      phone: '',
      role: 'patient',
      email: '',
      password: '',
      confirmPassword: ''
    }
  });

  useEffect(() => {
    setApiError('');
  }, [mode]);

  useEffect(() => {
    if (user) {
      nav(`/${user.role}`, { replace: true });
    }
  }, [user, nav]);

  async function onLoginSubmit(values: LoginValues) {
    setApiError('');
    try {
      const signedIn = await login({
        email: values.email || '',
        password: values.password || ''
      });
      nav(`/${signedIn.role}`, { replace: true });
    } catch (error) {
      setApiError(extractErrorMessage(error, 'Could not sign in. Please try again.'));
    }
  }

  async function onRegisterSubmit(values: RegisterValues) {
    setApiError('');
    try {
      const created = await register({
        name: values.name || '',
        email: values.email || '',
        phone: values.phone || '',
        password: values.password || '',
        confirmPassword: values.confirmPassword || '',
        role: values.role || 'patient'
      });
      nav(`/${created.role}`, { replace: true });
    } catch (error) {
      setApiError(extractErrorMessage(error, 'Could not create account. Please try again.'));
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="auth-brand" to="/">
          Medi<span>Book</span>
        </Link>

        <h1>{isLogin ? 'Sign in' : 'Create account'}</h1>
        <p>
          {isLogin
            ? 'Enter your credentials to access your MediBook account.'
            : 'Create a patient or doctor account to get started.'}
        </p>

        {apiError && (
          <div className="notice error" role="alert">
            {apiError}
          </div>
        )}

        {isLogin ? (
          <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} noValidate>
            <label className="field-label">
              Email address
              <input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...loginForm.register('email')}
              />
              {loginForm.formState.errors.email && (
                <small className="form-error">{loginForm.formState.errors.email.message}</small>
              )}
            </label>

            <label className="field-label">
              Password
              <div className="password-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  {...loginForm.register('password')}
                />
                <button type="button" onClick={() => setShowPassword((prev) => !prev)}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {loginForm.formState.errors.password && (
                <small className="form-error">{loginForm.formState.errors.password.message}</small>
              )}
            </label>

            <button
              type="submit"
              className="button button-primary full-width auth-submit"
              disabled={loginForm.formState.isSubmitting}
            >
              {loginForm.formState.isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        ) : (
          <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} noValidate>
            <label className="field-label">
              Full name
              <input
                autoComplete="name"
                placeholder="e.g. Aanya Patel"
                {...registerForm.register('name')}
              />
              {registerForm.formState.errors.name && (
                <small className="form-error">{registerForm.formState.errors.name.message}</small>
              )}
            </label>

            <label className="field-label">
              Phone number
              <input
                type="tel"
                autoComplete="tel"
                placeholder="+91 98765 43210"
                {...registerForm.register('phone')}
              />
              {registerForm.formState.errors.phone && (
                <small className="form-error">{registerForm.formState.errors.phone.message}</small>
              )}
            </label>

            <label className="field-label">
              Role
              <select {...registerForm.register('role')}>
                <option value="patient">Patient</option>
                <option value="doctor">Doctor</option>
              </select>
              {registerForm.formState.errors.role && (
                <small className="form-error">{registerForm.formState.errors.role.message}</small>
              )}
            </label>

            <label className="field-label">
              Email address
              <input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...registerForm.register('email')}
              />
              {registerForm.formState.errors.email && (
                <small className="form-error">{registerForm.formState.errors.email.message}</small>
              )}
            </label>

            <label className="field-label">
              Password
              <div className="password-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  {...registerForm.register('password')}
                />
                <button type="button" onClick={() => setShowPassword((prev) => !prev)}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {registerForm.formState.errors.password && (
                <small className="form-error">
                  {registerForm.formState.errors.password.message}
                </small>
              )}
            </label>

            <label className="field-label">
              Confirm password
              <div className="password-wrap">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Enter password again"
                  {...registerForm.register('confirmPassword')}
                />
                <button type="button" onClick={() => setShowConfirm((prev) => !prev)}>
                  {showConfirm ? 'Hide' : 'Show'}
                </button>
              </div>
              {registerForm.formState.errors.confirmPassword && (
                <small className="form-error">
                  {registerForm.formState.errors.confirmPassword.message}
                </small>
              )}
            </label>

            <button
              type="submit"
              className="button button-primary full-width auth-submit"
              disabled={registerForm.formState.isSubmitting}
            >
              {registerForm.formState.isSubmitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        )}

        <div className="auth-switch">
          {isLogin ? 'New to MediBook? ' : 'Already have an account? '}
          <Link to={isLogin ? '/register' : '/login'}>
            {isLogin ? 'Create an account' : 'Sign in'}
          </Link>
        </div>
      </section>
    </main>
  );
}

type StatusTab = 'all' | 'upcoming' | AppointmentStatus;

function filterAppointments(list: Appointment[], tab: StatusTab): Appointment[] {
  if (tab === 'all') return list;
  if (tab === 'upcoming') {
    return list.filter((item) => item.status === 'pending' || item.status === 'confirmed');
  }
  return list.filter((item) => item.status === tab);
}

export function Dashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctorData, setDoctorData] = useState<{
    doctor: Doctor;
    total: number;
    pending: number;
    confirmed: number;
    rejected: number;
    cancelled: number;
    completed: number;
    today: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [tab, setTab] = useState<StatusTab>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    try {
      setError('');
      if (user.role === 'patient') {
        const { data } = await api.get<{ appointments: Appointment[] }>('/appointments/my');
        setAppointments(data.appointments || []);
      } else if (user.role === 'doctor') {
        const { data } = await api.get<{
          doctor: Doctor;
          appointments: Appointment[];
          total: number;
          pending: number;
          confirmed: number;
          rejected: number;
          cancelled: number;
          completed: number;
          today: number;
        }>('/doctors/dashboard');
        setDoctorData(data);
        setAppointments(data.appointments || []);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load dashboard'));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    setLoading(true);
    loadDashboard();
  }, [loadDashboard]);

  async function handleCancel(id: string) {
    setNotice(null);
    setBusyId(id);
    try {
      await api.put(`/appointments/${id}/cancel`);
      await loadDashboard();
      setNotice({ type: 'success', text: 'Appointment cancelled and time slot released.' });
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Could not cancel appointment.') });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDoctorAction(id: string, status: 'confirmed' | 'rejected' | 'completed') {
    setNotice(null);
    setBusyId(id);
    try {
      await api.put(`/appointments/${id}/status`, { status });
      await loadDashboard();
      setNotice({ type: 'success', text: `Appointment marked as ${status}.` });
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Could not update appointment.') });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <Loading label="Loading your dashboard..." />;
  if (error) {
    return (
      <main className="page-wrap">
        <div className="notice error">{error}</div>
        <button type="button" className="button button-primary" onClick={loadDashboard}>
          Retry
        </button>
      </main>
    );
  }

  if (user?.role === 'patient') {
    const counts = {
      total: appointments.length,
      upcoming: appointments.filter((a) => ['pending', 'confirmed'].includes(a.status)).length,
      pending: appointments.filter((a) => a.status === 'pending').length,
      confirmed: appointments.filter((a) => a.status === 'confirmed').length,
      completed: appointments.filter((a) => a.status === 'completed').length,
      cancelled: appointments.filter((a) => a.status === 'cancelled').length,
      rejected: appointments.filter((a) => a.status === 'rejected').length
    };
    const filtered = filterAppointments(appointments, tab);

    return (
      <main className="page-wrap">
        <div className="dashboard-head">
          <div>
            <div className="eyebrow">Patient portal</div>
            <h1>Good to see you, {user.name.split(' ')[0]}.</h1>
            <p>Browse specialists, track upcoming visits, and manage your appointments.</p>
          </div>
          <div className="dashboard-head-actions">
            <Link className="button button-light" to="/profile">
              Edit profile
            </Link>
            <Link className="button button-primary" to="/doctors">
              Find a doctor <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        <div className="stats-grid stats-grid-6">
          <Stat label="Total" value={counts.total} icon={<CalendarDays />} />
          <Stat label="Upcoming" value={counts.upcoming} icon={<Clock3 />} />
          <Stat label="Pending" value={counts.pending} icon={<Clock3 />} />
          <Stat label="Confirmed" value={counts.confirmed} icon={<Check />} />
          <Stat label="Completed" value={counts.completed} icon={<ShieldCheck />} />
          <Stat label="Cancelled / Rej." value={counts.cancelled + counts.rejected} icon={<HeartPulse />} />
        </div>

        {notice && (
          <div className={`notice ${notice.type === 'error' ? 'error' : 'success'}`}>
            {notice.text}
          </div>
        )}

        <div className="section-head dashboard-section-head">
          <div>
            <h2>My appointments</h2>
            <p className="section-sub">Your upcoming and past consultations.</p>
          </div>
          <Link className="inline-link" to="/appointments">
            Full appointment history <ArrowRight size={16} />
          </Link>
        </div>

        <div className="filter-tabs" role="tablist">
          {(
            [
              ['all', `All (${counts.total})`],
              ['upcoming', `Upcoming (${counts.upcoming})`],
              ['pending', `Pending (${counts.pending})`],
              ['confirmed', `Confirmed (${counts.confirmed})`],
              ['completed', `Completed (${counts.completed})`],
              ['cancelled', `Cancelled (${counts.cancelled})`],
              ['rejected', `Rejected (${counts.rejected})`]
            ] as const
          ).map(([key, label]) => (
            <button
              type="button"
              key={key}
              className={`tab-btn ${tab === key ? 'active' : ''}`}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <AppointmentList appointments={filtered} busyId={busyId} onCancel={handleCancel} />
      </main>
    );
  }

  if (user?.role === 'doctor' && doctorData) {
    const { doctor } = doctorData;
    const filtered = filterAppointments(appointments, tab);
    const photo = doctor.profileImage || doctor.userId?.profileImage;
    const docName = doctor.userId?.name || user.name;

    return (
      <main className="page-wrap">
        <div className="dashboard-head">
          <div>
            <div className="eyebrow">Your practice</div>
            <h1>Welcome, Dr. {docName.split(' ')[0]}.</h1>
            <p>Manage your professional profile, open slots, and patient appointment requests.</p>
          </div>
          <div className="dashboard-head-actions">
            <Link className="button button-light" to="/manage-profile">
              Edit profile
            </Link>
            <Link className="button button-primary" to="/manage-availability">
              Manage availability <CalendarDays size={16} />
            </Link>
          </div>
        </div>

        <div
          className={`notice ${
            doctor.approvalStatus === 'approved'
              ? 'success'
              : doctor.approvalStatus === 'rejected'
                ? 'error'
                : 'warning'
          }`}
        >
          <strong>Approval status: {doctor.approvalStatus.toUpperCase()}</strong>
          {doctor.approvalStatus === 'approved' &&
            ' — Your profile is live in patient search and open for bookings.'}
          {doctor.approvalStatus === 'pending' &&
            ' — You can complete your profile and set availability now. Patients can book once an administrator approves your profile.'}
          {doctor.approvalStatus === 'rejected' &&
            ' — Your profile is hidden from patient search and cannot accept bookings. Update your credentials or contact support.'}
        </div>

        <section className="content-card doctor-summary-card">
          <div className="profile-photo">
            {photo ? (
              <img src={assetUrl(photo)} alt={`Dr. ${docName}`} />
            ) : (
              docName
                .split(' ')
                .map((x) => x[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()
            )}
          </div>
          <div className="doctor-summary-body">
            <div className="doctor-summary-top">
              <div>
                <span className="specialty-pill">{doctor.specialization}</span>
                <h2>Dr. {docName}</h2>
                <p>
                  {doctor.qualification} · {doctor.experience} years experience · ₹
                  {doctor.consultationFee} / visit
                </p>
              </div>
              <Link className="button button-light small" to="/manage-profile/photo">
                Update photo
              </Link>
            </div>
            <div className="doctor-summary-meta">
              <span>
                <Mail size={14} /> {doctor.userId?.email || user.email}
              </span>
              {(doctor.userId?.phone || user.phone) && (
                <span>
                  <Phone size={14} /> {doctor.userId?.phone || user.phone}
                </span>
              )}
              <span>
                <MapPin size={14} /> {doctor.clinicAddress || 'Clinic address not added yet'}
              </span>
            </div>
            {doctor.bio && <p className="doctor-summary-bio">{doctor.bio}</p>}
          </div>
        </section>

        <div className="stats-grid stats-grid-6">
          <Stat label="Total" value={doctorData.total} icon={<CalendarDays />} />
          <Stat label="Pending" value={doctorData.pending} icon={<Clock3 />} />
          <Stat label="Today's visits" value={doctorData.today} icon={<Users />} />
          <Stat label="Confirmed" value={doctorData.confirmed} icon={<Check />} />
          <Stat label="Completed" value={doctorData.completed} icon={<ShieldCheck />} />
          <Stat label="Rejected" value={doctorData.rejected} icon={<HeartPulse />} />
        </div>

        {notice && (
          <div className={`notice ${notice.type === 'error' ? 'error' : 'success'}`}>
            {notice.text}
          </div>
        )}

        <div className="section-head dashboard-section-head">
          <div>
            <h2>Patient appointments</h2>
            <p className="section-sub">Review requests, confirm visits, and complete consultations.</p>
          </div>
          <Link className="inline-link" to="/doctor/appointments">
            View all appointments <ArrowRight size={16} />
          </Link>
        </div>

        <div className="filter-tabs" role="tablist">
          {(
            [
              ['all', `All (${doctorData.total})`],
              ['pending', `Pending (${doctorData.pending})`],
              ['confirmed', `Confirmed (${doctorData.confirmed})`],
              ['completed', `Completed (${doctorData.completed})`],
              ['rejected', `Rejected (${doctorData.rejected})`],
              ['cancelled', `Cancelled (${doctorData.cancelled})`]
            ] as const
          ).map(([key, label]) => (
            <button
              type="button"
              key={key}
              className={`tab-btn ${tab === key ? 'active' : ''}`}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <AppointmentList
          appointments={filtered}
          doctor
          busyId={busyId}
          onAction={handleDoctorAction}
        />
      </main>
    );
  }

  return null;
}

function Stat({ label, value, icon }: { label: string; value?: number; icon: React.ReactNode }) {
  return (
    <div className="stat-card">
      <span className="stat-icon">{icon}</span>
      <span className="stat-label">{label}</span>
      <b>{value ?? 0}</b>
    </div>
  );
}

export function AppointmentsPage() {
  const { user } = useAuth();
  const isDoctor = user?.role === 'doctor';
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [tab, setTab] = useState<StatusTab>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError('');
      const { data } = await api.get<{ appointments: Appointment[] }>(
        isDoctor ? '/appointments/doctor' : '/appointments/my'
      );
      setAppointments(data.appointments || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load appointments'));
    } finally {
      setLoading(false);
    }
  }, [isDoctor]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  async function action(id: string, status: 'confirmed' | 'rejected' | 'completed') {
    setNotice(null);
    setBusyId(id);
    try {
      await api.put(`/appointments/${id}/status`, { status });
      await load();
      setNotice({ type: 'success', text: `Appointment marked as ${status}.` });
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Could not update appointment') });
    } finally {
      setBusyId(null);
    }
  }

  async function cancel(id: string) {
    setNotice(null);
    setBusyId(id);
    try {
      await api.put(`/appointments/${id}/cancel`);
      await load();
      setNotice({ type: 'success', text: 'Appointment cancelled and time slot released.' });
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Could not cancel appointment') });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <Loading label="Loading appointments..." />;

  const filtered = filterAppointments(appointments, tab);

  return (
    <main className="page-wrap">
      <div className="page-heading">
        <div className="eyebrow">{isDoctor ? 'Practice schedule' : 'Your care history'}</div>
        <h1>Appointments</h1>
        <p>Keep track of upcoming visits, pending requests, and appointment history.</p>
      </div>

      {error && <div className="notice error">{error}</div>}
      {notice && (
        <div className={`notice ${notice.type === 'error' ? 'error' : 'success'}`}>
          {notice.text}
        </div>
      )}

      <div className="filter-tabs" role="tablist">
        {(
          [
            ['all', `All (${appointments.length})`],
            ['pending', `Pending (${appointments.filter((a) => a.status === 'pending').length})`],
            ['confirmed', `Confirmed (${appointments.filter((a) => a.status === 'confirmed').length})`],
            ['completed', `Completed (${appointments.filter((a) => a.status === 'completed').length})`],
            ['cancelled', `Cancelled (${appointments.filter((a) => a.status === 'cancelled').length})`],
            ['rejected', `Rejected (${appointments.filter((a) => a.status === 'rejected').length})`]
          ] as const
        ).map(([key, label]) => (
          <button
            type="button"
            key={key}
            className={`tab-btn ${tab === key ? 'active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <AppointmentList
        appointments={filtered}
        doctor={isDoctor}
        busyId={busyId}
        onAction={action}
        onCancel={cancel}
      />
    </main>
  );
}

const doctorProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z
    .string()
    .trim()
    .max(20, 'Phone number is too long')
    .refine(
      (val) => !val || (/^[+\d\s()-]{7,20}$/.test(val) && (val.match(/\d/g) || []).length >= 7),
      'Enter a valid phone number (7–15 digits)'
    ),
  specialization: z
    .string()
    .trim()
    .min(2, 'Specialization must be at least 2 characters')
    .max(100),
  qualification: z
    .string()
    .trim()
    .min(2, 'Qualification must be at least 2 characters')
    .max(120),
  experience: z.coerce
    .number({ invalid_type_error: 'Enter years of experience' })
    .min(0, 'Experience cannot be negative')
    .max(80, 'Experience must be 80 years or fewer'),
  consultationFee: z.coerce
    .number({ invalid_type_error: 'Enter consultation fee' })
    .min(0, 'Consultation fee cannot be negative')
    .max(100000, 'Fee must be 100,000 or lower'),
  clinicAddress: z.string().trim().max(300, 'Clinic address must be 300 characters or fewer'),
  bio: z.string().trim().max(2000, 'Biography must be 2000 characters or fewer')
});

type DoctorProfileValues = z.infer<typeof doctorProfileSchema>;

export function ManageProfile() {
  const { updateUser } = useAuth();
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [approvalStatus, setApprovalStatus] = useState<'pending' | 'approved' | 'rejected'>(
    'pending'
  );
  const [photoPath, setPhotoPath] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<DoctorProfileValues>({
    resolver: zodResolver(doctorProfileSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      specialization: '',
      qualification: '',
      experience: 0,
      consultationFee: 500,
      clinicAddress: '',
      bio: ''
    }
  });

  useEffect(() => {
    api
      .get<{ doctor: Doctor }>('/doctors/dashboard')
      .then(({ data }) => {
        const doc = data.doctor;
        setApprovalStatus(doc.approvalStatus);
        setPhotoPath(doc.profileImage || doc.userId?.profileImage || '');
        reset({
          name: doc.userId?.name || '',
          email: doc.userId?.email || '',
          phone: doc.userId?.phone || '',
          specialization: doc.specialization || '',
          qualification: doc.qualification || '',
          experience: doc.experience ?? 0,
          consultationFee: doc.consultationFee ?? 500,
          clinicAddress: doc.clinicAddress || '',
          bio: doc.bio || ''
        });
      })
      .catch((err) => setLoadError(extractErrorMessage(err, 'Could not load doctor profile.')))
      .finally(() => setReady(true));
  }, [reset]);

  async function handlePhotoUpload(file?: File) {
    if (!file) return;
    setStatus(null);
    const body = new FormData();
    body.append('image', file);
    setPhotoBusy(true);
    try {
      const { data } = await api.post<{ profileImage: string; user: User }>(
        '/doctors/profile-image',
        body
      );
      setPhotoPath(data.profileImage);
      updateUser(data.user);
      setStatus({ type: 'success', text: 'Profile photo uploaded and saved.' });
    } catch (err) {
      setStatus({ type: 'error', text: extractErrorMessage(err, 'Photo upload failed.') });
    } finally {
      setPhotoBusy(false);
    }
  }

  async function onSubmit(values: DoctorProfileValues) {
    setStatus(null);
    try {
      const { data } = await api.put<{ doctor: Doctor; user: User }>('/doctors/profile', values);
      updateUser(data.user);
      setApprovalStatus(data.doctor.approvalStatus);
      reset({
        name: data.doctor.userId?.name || '',
        email: data.doctor.userId?.email || '',
        phone: data.doctor.userId?.phone || '',
        specialization: data.doctor.specialization || '',
        qualification: data.doctor.qualification || '',
        experience: data.doctor.experience ?? 0,
        consultationFee: data.doctor.consultationFee ?? 500,
        clinicAddress: data.doctor.clinicAddress || '',
        bio: data.doctor.bio || ''
      });
      setStatus({ type: 'success', text: 'Professional profile saved successfully.' });
    } catch (err) {
      setStatus({ type: 'error', text: extractErrorMessage(err, 'Could not save profile.') });
    }
  }

  if (!ready) return <Loading label="Loading doctor profile..." />;
  if (loadError) {
    return (
      <main className="page-wrap">
        <div className="notice error">{loadError}</div>
      </main>
    );
  }

  return (
    <main className="page-wrap">
      <div className="dashboard-head">
        <div>
          <div className="eyebrow">Your practice</div>
          <h1>Doctor professional profile</h1>
          <p>Update your personal contact details, credentials, consultation fee, and clinic address.</p>
        </div>
        <span className={`status status-${approvalStatus === 'approved' ? 'confirmed' : approvalStatus}`}>
          Approval: {approvalStatus}
        </span>
      </div>

      <section className="content-card profile-photo-banner">
        <div className="profile-photo-preview">
          {photoPath ? (
            <img src={assetUrl(photoPath)} alt="Doctor profile" />
          ) : (
            <Users size={26} />
          )}
        </div>
        <div className="profile-photo-meta">
          <h2>Profile photo</h2>
          <p>Displayed on patient discovery and your doctor card. JPG, PNG, or WebP up to 4 MB.</p>
          <label className="button button-light small">
            <UploadCloud size={16} />
            {photoBusy ? 'Uploading...' : 'Upload photo'}
            <input
              hidden
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={photoBusy}
              onChange={(e) => {
                handlePhotoUpload(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </section>

      <form className="edit-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <label className="field-label">
          Full name
          <input {...register('name')} placeholder="Dr. Full Name" />
          {errors.name && <small className="form-error">{errors.name.message}</small>}
        </label>

        <label className="field-label">
          Email address
          <input type="email" {...register('email')} placeholder="doctor@clinic.com" />
          {errors.email && <small className="form-error">{errors.email.message}</small>}
        </label>

        <label className="field-label">
          Phone number
          <input {...register('phone')} placeholder="+91 98765 43210" />
          {errors.phone && <small className="form-error">{errors.phone.message}</small>}
        </label>

        <label className="field-label">
          Specialization
          <input {...register('specialization')} placeholder="e.g. Cardiology" />
          {errors.specialization && (
            <small className="form-error">{errors.specialization.message}</small>
          )}
        </label>

        <label className="field-label">
          Qualification
          <input {...register('qualification')} placeholder="e.g. MBBS, MD (Cardiology)" />
          {errors.qualification && (
            <small className="form-error">{errors.qualification.message}</small>
          )}
        </label>

        <label className="field-label">
          Years of experience
          <input type="number" min="0" max="80" {...register('experience')} />
          {errors.experience && <small className="form-error">{errors.experience.message}</small>}
        </label>

        <label className="field-label">
          Consultation fee (₹)
          <input type="number" min="0" max="100000" {...register('consultationFee')} />
          {errors.consultationFee && (
            <small className="form-error">{errors.consultationFee.message}</small>
          )}
        </label>

        <label className="field-label">
          Clinic address
          <textarea
            rows={3}
            {...register('clinicAddress')}
            placeholder="Clinic name, street, city"
          />
          {errors.clinicAddress && (
            <small className="form-error">{errors.clinicAddress.message}</small>
          )}
        </label>

        <label className="field-label wide">
          Professional biography
          <textarea
            rows={5}
            {...register('bio')}
            placeholder="Describe your medical background, focus areas, and patient approach"
          />
          {errors.bio && <small className="form-error">{errors.bio.message}</small>}
        </label>

        <div className="wide form-actions-row">
          <button type="submit" disabled={isSubmitting} className="button button-primary">
            {isSubmitting ? 'Saving changes...' : 'Save changes'} <Check size={16} />
          </button>
          {status && (
            <div className={`notice ${status.type === 'error' ? 'error' : 'success'} inline-notice`}>
              {status.text}
            </div>
          )}
        </div>
      </form>
    </main>
  );
}

export function AvailabilityPage() {
  const minDate = clinicNowParts().date;
  const [form, setForm] = useState({
    date: minDate,
    startTime: '09:00',
    endTime: '13:00',
    slotDuration: 30
  });
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<{ availability: AvailabilitySlot[] }>('/availability/mine');
      setSlots(data.availability || []);
    } catch (err) {
      setStatus({ type: 'error', text: extractErrorMessage(err, 'Could not load availability') });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function addSlots(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    if (form.endTime <= form.startTime) {
      setStatus({ type: 'error', text: 'End time must be after start time.' });
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post<{ added: number; message: string }>('/availability', form);
      setStatus({ type: 'success', text: data.message || `${data.added} slots added.` });
      await load();
    } catch (err) {
      setStatus({
        type: 'error',
        text: extractErrorMessage(err, 'Could not add availability slots.')
      });
    } finally {
      setBusy(false);
    }
  }

  async function removeSlot(id: string) {
    setStatus(null);
    setRemovingId(id);
    try {
      await api.delete(`/availability/${id}`);
      setStatus({ type: 'success', text: 'Unused availability slot removed.' });
      await load();
    } catch (err) {
      setStatus({ type: 'error', text: extractErrorMessage(err, 'Could not remove slot.') });
    } finally {
      setRemovingId(null);
    }
  }

  const availableSlots = slots.filter((slot) => !slot.isBooked);
  const bookedSlots = slots.filter((slot) => slot.isBooked);

  return (
    <main className="page-wrap">
      <div className="page-heading">
        <div className="eyebrow">Your schedule</div>
        <h1>Manage availability</h1>
        <p>
          Select a future date and time window. MediBook generates bookable slots automatically.
        </p>
      </div>

      <form className="availability-form" onSubmit={addSlots}>
        <label className="field-label">
          Date
          <input
            type="date"
            min={minDate}
            required
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
        </label>
        <label className="field-label">
          Start time
          <input
            type="time"
            required
            value={form.startTime}
            onChange={(e) => setForm({ ...form, startTime: e.target.value })}
          />
        </label>
        <label className="field-label">
          End time
          <input
            type="time"
            required
            value={form.endTime}
            onChange={(e) => setForm({ ...form, endTime: e.target.value })}
          />
        </label>
        <label className="field-label">
          Slot length
          <select
            value={form.slotDuration}
            onChange={(e) => setForm({ ...form, slotDuration: Number(e.target.value) })}
          >
            <option value={15}>15 minutes</option>
            <option value={30}>30 minutes</option>
            <option value={45}>45 minutes</option>
            <option value={60}>1 hour</option>
          </select>
        </label>
        <button type="submit" className="button button-primary" disabled={busy}>
          {busy ? 'Generating...' : 'Add time slots'} <ArrowRight size={16} />
        </button>
      </form>

      {status && (
        <div className={`notice ${status.type === 'error' ? 'error' : 'success'}`}>
          {status.text}
        </div>
      )}

      {loading ? (
        <Loading label="Loading your slots..." />
      ) : (
        <>
          <div className="section-head dashboard-section-head">
            <div>
              <h2>Available slots ({availableSlots.length})</h2>
              <p className="section-sub">
                Unbooked future slots open to patients. Only unused slots can be removed.
              </p>
            </div>
          </div>

          <div className="appointment-list">
            {availableSlots.length ? (
              availableSlots.map((slot) => (
                <div className="appointment-row" key={slot._id}>
                  <span className="appt-icon">
                    <Clock3 />
                  </span>
                  <div className="appt-main">
                    <b>{slot.date}</b>
                    <span>
                      {slot.startTime} – {slot.endTime}
                    </span>
                    <small>{slot.slotDuration} minutes</small>
                  </div>
                  <span className="status status-confirmed">Available</span>
                  <button
                    type="button"
                    className="button button-light small"
                    disabled={removingId === slot._id}
                    onClick={() => removeSlot(slot._id)}
                  >
                    {removingId === slot._id ? 'Removing...' : 'Remove'}
                  </button>
                </div>
              ))
            ) : (
              <div className="empty-panel">No open availability slots yet.</div>
            )}
          </div>

          <div className="section-head dashboard-section-head">
            <div>
              <h2>Booked slots ({bookedSlots.length})</h2>
              <p className="section-sub">
                Slots reserved by active patient appointments cannot be deleted.
              </p>
            </div>
          </div>

          <div className="appointment-list">
            {bookedSlots.length ? (
              bookedSlots.map((slot) => (
                <div className="appointment-row" key={slot._id}>
                  <span className="appt-icon">
                    <CalendarDays />
                  </span>
                  <div className="appt-main">
                    <b>
                      {slot.date} · {slot.startTime} – {slot.endTime}
                    </b>
                    <span>
                      {slot.appointment
                        ? `Patient: ${slot.appointment.patientName}${
                            slot.appointment.patientPhone ? ` (${slot.appointment.patientPhone})` : ''
                          }`
                        : 'Reserved appointment'}
                    </span>
                    {slot.appointment?.reason && <small>{slot.appointment.reason}</small>}
                  </div>
                  <span className={`status status-${slot.appointment?.status || 'pending'}`}>
                    {slot.appointment?.status || 'booked'}
                  </span>
                </div>
              ))
            ) : (
              <div className="empty-panel">No booked slots yet.</div>
            )}
          </div>
        </>
      )}
    </main>
  );
}

export function AdminTable({ kind }: { kind: 'users' | 'doctors' | 'appointments' }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);

  useEffect(() => {
    setFilter('all');
    setSearch('');
    setNotice(null);
  }, [kind]);

  const load = useCallback(async () => {
    try {
      setError('');
      const { data } = await api.get(`/admin/${kind}`);
      setItems(data[kind] || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load records'));
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  async function toggleDoctor(
    doctor: Doctor,
    change: { approvalStatus?: 'approved' | 'rejected' | 'pending'; isActive?: boolean }
  ) {
    setNotice(null);
    setBusyId(doctor._id);
    try {
      await api.put(`/admin/doctors/${doctor._id}/status`, change);
      await load();
      setNotice({ type: 'success', text: 'Doctor status updated.' });
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Could not update doctor') });
    } finally {
      setBusyId(null);
    }
  }

  async function toggleUser(userItem: User, isActive: boolean) {
    setNotice(null);
    setBusyId(userItem._id || userItem.id);
    try {
      await api.put(`/admin/users/${userItem._id || userItem.id}/status`, { isActive });
      await load();
      setNotice({
        type: 'success',
        text: `User account ${isActive ? 'activated' : 'deactivated'}.`
      });
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Could not update user') });
    } finally {
      setBusyId(null);
    }
  }

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (kind === 'users') {
        const matchesRole = filter === 'all' || item.role === filter;
        const matchesSearch =
          !q ||
          item.name?.toLowerCase().includes(q) ||
          item.email?.toLowerCase().includes(q);
        return matchesRole && matchesSearch;
      }
      if (kind === 'doctors') {
        const matchesStatus = filter === 'all' || item.approvalStatus === filter;
        const matchesSearch =
          !q ||
          item.userId?.name?.toLowerCase().includes(q) ||
          item.specialization?.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
      }
      const matchesStatus = filter === 'all' || item.status === filter;
      const matchesSearch =
        !q ||
        item.patientId?.name?.toLowerCase().includes(q) ||
        item.doctorId?.userId?.name?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [filter, items, kind, search]);

  const title = {
    users: 'Manage users',
    doctors: 'Review and manage doctors',
    appointments: 'All appointments'
  }[kind];

  const filterOptions =
    kind === 'users'
      ? ['all', 'patient', 'doctor', 'admin']
      : kind === 'doctors'
        ? ['all', 'pending', 'approved', 'rejected']
        : ['all', 'pending', 'confirmed', 'completed', 'cancelled', 'rejected'];

  return (
    <main className="page-wrap">
      <div className="page-heading">
        <div className="eyebrow">Platform management</div>
        <h1>{title}</h1>
        <p>Filter, inspect, and manage records directly from the MediBook database.</p>
      </div>

      <div className="admin-controls">
        <div className="filter-tabs">
          {filterOptions.map((opt) => (
            <button
              type="button"
              key={opt}
              className={`tab-btn ${filter === opt ? 'active' : ''}`}
              onClick={() => setFilter(opt)}
            >
              {opt === 'all' ? `All (${items.length})` : opt}
            </button>
          ))}
        </div>
        <label className="admin-search-box">
          <Search size={16} />
          <input
            placeholder={`Search ${kind}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>

      {error && <div className="notice error">{error}</div>}
      {notice && (
        <div className={`notice ${notice.type === 'error' ? 'error' : 'success'}`}>
          {notice.text}
        </div>
      )}

      {loading ? (
        <Loading label={`Loading ${kind}...`} />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {kind === 'users' && (
                  <>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>State</th>
                    <th>Action</th>
                  </>
                )}
                {kind === 'doctors' && (
                  <>
                    <th>Doctor</th>
                    <th>Specialty</th>
                    <th>Credentials</th>
                    <th>Fee</th>
                    <th>Approval</th>
                    <th>Account</th>
                    <th>Actions</th>
                  </>
                )}
                {kind === 'appointments' && (
                  <>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date & Time</th>
                    <th>Reason</th>
                    <th>Status</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                if (kind === 'users') {
                  const uid = item._id || item.id;
                  return (
                    <tr key={uid}>
                      <td>{item.name}</td>
                      <td>{item.email}</td>
                      <td>{item.phone || '—'}</td>
                      <td className="capitalize">{item.role}</td>
                      <td>
                        <span className={`status ${item.isActive ? 'status-confirmed' : 'status-rejected'}`}>
                          {item.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        {item.role !== 'admin' ? (
                          <button
                            type="button"
                            className="button button-light small"
                            disabled={busyId === uid}
                            onClick={() => toggleUser(item, !item.isActive)}
                          >
                            {item.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        ) : (
                          'Protected'
                        )}
                      </td>
                    </tr>
                  );
                }

                if (kind === 'doctors') {
                  const isActive = Boolean(item.userId?.isActive);
                  return (
                    <tr key={item._id}>
                      <td>
                        <strong>Dr. {item.userId?.name || 'Doctor'}</strong>
                        <div className="table-sub">{item.userId?.email}</div>
                      </td>
                      <td>{item.specialization}</td>
                      <td>
                        {item.qualification}
                        <div className="table-sub">{item.experience} yrs exp</div>
                      </td>
                      <td>₹{item.consultationFee}</td>
                      <td>
                        <span
                          className={`status status-${
                            item.approvalStatus === 'approved' ? 'confirmed' : item.approvalStatus
                          }`}
                        >
                          {item.approvalStatus}
                        </span>
                      </td>
                      <td>
                        <span className={`status ${isActive ? 'status-confirmed' : 'status-rejected'}`}>
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="button button-light small"
                            onClick={() => setSelectedDoctor(item)}
                          >
                            <Eye size={14} /> Details
                          </button>
                          {item.approvalStatus !== 'approved' && (
                            <button
                              type="button"
                              className="button button-primary small"
                              disabled={busyId === item._id}
                              onClick={() => toggleDoctor(item, { approvalStatus: 'approved' })}
                            >
                              Approve
                            </button>
                          )}
                          {item.approvalStatus !== 'rejected' && (
                            <button
                              type="button"
                              className="button button-light small"
                              disabled={busyId === item._id}
                              onClick={() => toggleDoctor(item, { approvalStatus: 'rejected' })}
                            >
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            className="button button-light small"
                            disabled={busyId === item._id}
                            onClick={() => toggleDoctor(item, { isActive: !isActive })}
                          >
                            {isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.patientId?.name || 'Patient'}</strong>
                      <div className="table-sub">{item.patientId?.phone || item.patientId?.email}</div>
                    </td>
                    <td>
                      <strong>Dr. {item.doctorId?.userId?.name || 'Doctor'}</strong>
                      <div className="table-sub">{item.doctorId?.specialization}</div>
                    </td>
                    <td>
                      {item.appointmentDate} · {item.appointmentTime} – {item.endTime}
                    </td>
                    <td>{item.reason || 'General consultation'}</td>
                    <td>
                      <span className={`status status-${item.status}`}>{item.status}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!filteredItems.length && <div className="table-empty">No matching records found.</div>}
        </div>
      )}

      <Dialog.Root
        open={Boolean(selectedDoctor)}
        onOpenChange={(open) => !open && setSelectedDoctor(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content dialog-wide">
            <Dialog.Title className="dialog-title">
              Dr. {selectedDoctor?.userId?.name || 'Doctor'}
            </Dialog.Title>
            <Dialog.Description className="dialog-description">
              Full professional and contact profile for administrative review.
            </Dialog.Description>
            {selectedDoctor && (
              <div className="doctor-detail-modal">
                {(selectedDoctor.profileImage || selectedDoctor.userId?.profileImage) && (
                  <img
                    className="uploaded-photo"
                    src={assetUrl(selectedDoctor.profileImage || selectedDoctor.userId?.profileImage)}
                    alt={`Dr. ${selectedDoctor.userId?.name}`}
                  />
                )}
                <dl className="detail-grid">
                  <div>
                    <dt>Email</dt>
                    <dd>{selectedDoctor.userId?.email || '—'}</dd>
                  </div>
                  <div>
                    <dt>Phone</dt>
                    <dd>{selectedDoctor.userId?.phone || '—'}</dd>
                  </div>
                  <div>
                    <dt>Specialization</dt>
                    <dd>{selectedDoctor.specialization}</dd>
                  </div>
                  <div>
                    <dt>Qualification</dt>
                    <dd>{selectedDoctor.qualification}</dd>
                  </div>
                  <div>
                    <dt>Experience</dt>
                    <dd>{selectedDoctor.experience} years</dd>
                  </div>
                  <div>
                    <dt>Consultation fee</dt>
                    <dd>₹{selectedDoctor.consultationFee}</dd>
                  </div>
                  <div className="detail-wide">
                    <dt>Clinic address</dt>
                    <dd>{selectedDoctor.clinicAddress || 'Not provided'}</dd>
                  </div>
                  <div className="detail-wide">
                    <dt>Biography</dt>
                    <dd>{selectedDoctor.bio || 'No biography provided'}</dd>
                  </div>
                </dl>
              </div>
            )}
            <div className="dialog-actions">
              <Dialog.Close asChild>
                <button type="button" className="button button-light">
                  Close
                </button>
              </Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </main>
  );
}
