import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  const roleLinks =
    user?.role === 'patient'
      ? [
          { to: '/patient', label: 'Dashboard' },
          { to: '/appointments', label: 'Appointments' },
          { to: '/profile', label: 'Profile' }
        ]
      : user?.role === 'doctor'
        ? [
            { to: '/doctor', label: 'Dashboard' },
            { to: '/doctor/appointments', label: 'Appointments' },
            { to: '/manage-availability', label: 'Availability' },
            { to: '/manage-profile', label: 'Profile' }
          ]
        : user?.role === 'admin'
          ? [
              { to: '/admin', label: 'Overview' },
              { to: '/admin/users', label: 'Users' },
              { to: '/admin/doctors', label: 'Doctors' },
              { to: '/admin/appointments', label: 'Appointments' }
            ]
          : [];

  function handleSignOut() {
    logout();
    setOpen(false);
    navigate('/', { replace: true });
  }

  return (
    <header className="topbar">
      <Link className="brand" to="/">
        Medi<span>Book</span>
      </Link>

      <button
        type="button"
        className="mobile-toggle"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle navigation"
        aria-expanded={open}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      <nav className={open ? 'nav-links open' : 'nav-links'} aria-label="Main navigation">
        <NavLink to="/" end>
          Home
        </NavLink>
        {(!user || user.role === 'patient') && <NavLink to="/doctors">Find doctors</NavLink>}
        {!user && (
          <>
            <a href="/#how" onClick={() => setOpen(false)}>
              How it works
            </a>
            <a href="/#contact" onClick={() => setOpen(false)}>
              Contact
            </a>
          </>
        )}
        {roleLinks.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === `/${user?.role}`}>
            {item.label}
          </NavLink>
        ))}

        {open && (
          <div className="mobile-auth-actions">
            {user ? (
              <button type="button" className="button button-primary small" onClick={handleSignOut}>
                Sign out
              </button>
            ) : (
              <>
                <Link className="button button-light small" to="/login">
                  Log in
                </Link>
                <Link className="button button-primary small" to="/register">
                  Get started
                </Link>
              </>
            )}
          </div>
        )}
      </nav>

      <div className="nav-actions">
        {user ? (
          <>
            <span className="user-pill" title={user.email}>
              {user.name.split(' ')[0]} · {user.role}
            </span>
            <button type="button" className="button button-primary small" onClick={handleSignOut}>
              Sign out
            </button>
          </>
        ) : (
          <>
            <Link className="text-link" to="/login">
              Log in
            </Link>
            <Link className="button button-primary small" to="/register">
              Get started
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
