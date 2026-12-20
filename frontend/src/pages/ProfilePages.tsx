import { zodResolver } from '@hookform/resolvers/zod';
import { Check, UploadCloud, User as UserIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import Loading from '../components/Loading';
import { useAuth } from '../context/AuthContext';
import api, { assetUrl, extractErrorMessage } from '../services/api';
import type { Doctor, User } from '../types';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Name is too long'),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z
    .string()
    .trim()
    .max(20, 'Phone number is too long')
    .refine(
      (val) => !val || (/^[+\d\s()-]{7,20}$/.test(val) && (val.match(/\d/g) || []).length >= 7),
      'Enter a valid phone number (7–15 digits)'
    )
});

type ProfileValues = z.infer<typeof profileSchema>;

export function PatientProfile() {
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoPath, setPhotoPath] = useState('');
  const { updateUser } = useAuth();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: '', email: '', phone: '' }
  });

  useEffect(() => {
    api
      .get<{ user: User }>('/auth/me')
      .then(({ data }) => {
        reset({
          name: data.user.name,
          email: data.user.email,
          phone: data.user.phone || ''
        });
        setPhotoPath(data.user.profileImage || '');
      })
      .catch((error) => setLoadError(extractErrorMessage(error, 'Could not load your profile.')))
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
        '/auth/profile-image',
        body
      );
      setPhotoPath(data.profileImage);
      updateUser(data.user);
      setStatus({ type: 'success', text: 'Profile photo updated successfully.' });
    } catch (error) {
      setStatus({ type: 'error', text: extractErrorMessage(error, 'Could not upload photo.') });
    } finally {
      setPhotoBusy(false);
    }
  }

  async function onSubmit(values: ProfileValues) {
    setStatus(null);
    try {
      const { data } = await api.put<{ user: User }>('/auth/profile', values);
      updateUser(data.user);
      reset({
        name: data.user.name,
        email: data.user.email,
        phone: data.user.phone || ''
      });
      setStatus({ type: 'success', text: 'Profile changes saved successfully.' });
    } catch (error) {
      setStatus({ type: 'error', text: extractErrorMessage(error, 'Could not save profile.') });
    }
  }

  if (!ready) return <Loading label="Loading your profile..." />;
  if (loadError) {
    return (
      <main className="page-wrap">
        <div className="notice error">{loadError}</div>
      </main>
    );
  }

  return (
    <main className="page-wrap">
      <div className="page-heading">
        <div className="eyebrow">Your account</div>
        <h1>Personal profile</h1>
        <p>Keep your contact information and profile photo up to date.</p>
      </div>

      <section className="content-card profile-photo-banner">
        <div className="profile-photo-preview">
          {photoPath ? (
            <img src={assetUrl(photoPath)} alt="Patient profile" />
          ) : (
            <UserIcon size={28} />
          )}
        </div>
        <div className="profile-photo-meta">
          <h2>Profile photo</h2>
          <p>JPG, PNG, or WebP up to 4 MB.</p>
          <label className="button button-light small">
            <UploadCloud size={16} />
            {photoBusy ? 'Uploading...' : 'Upload new photo'}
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
          <input {...register('name')} placeholder="Your full name" />
          {errors.name && <small className="form-error">{errors.name.message}</small>}
        </label>
        <label className="field-label">
          Email address
          <input type="email" {...register('email')} placeholder="you@example.com" />
          {errors.email && <small className="form-error">{errors.email.message}</small>}
        </label>
        <label className="field-label">
          Phone number
          <input {...register('phone')} placeholder="+91 98765 43210" />
          {errors.phone && <small className="form-error">{errors.phone.message}</small>}
        </label>
        <div className="wide form-actions-row">
          <button type="submit" disabled={isSubmitting} className="button button-primary">
            {isSubmitting ? 'Saving...' : 'Save profile'} <Check size={16} />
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

export function DoctorPhotoPage() {
  const [photo, setPhoto] = useState('');
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const { updateUser } = useAuth();

  useEffect(() => {
    api
      .get<{ doctor: Doctor }>('/doctors/dashboard')
      .then(({ data }) => {
        setPhoto(data.doctor?.profileImage || data.doctor?.userId?.profileImage || '');
      })
      .catch((error) => {
        setStatus({ type: 'error', text: extractErrorMessage(error, 'Could not load current photo.') });
      })
      .finally(() => setLoading(false));
  }, []);

  async function upload(file?: File) {
    if (!file) return;
    setStatus(null);
    const body = new FormData();
    body.append('image', file);
    setBusy(true);
    try {
      const { data } = await api.post<{ profileImage: string; user: User }>(
        '/doctors/profile-image',
        body
      );
      setPhoto(data.profileImage);
      updateUser(data.user);
      setStatus({ type: 'success', text: 'Profile photo uploaded and saved.' });
    } catch (error) {
      setStatus({ type: 'error', text: extractErrorMessage(error, 'Upload failed.') });
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Loading label="Loading profile photo..." />;

  return (
    <main className="page-wrap">
      <div className="page-heading">
        <div className="eyebrow">Your practice</div>
        <h1>Profile photo</h1>
        <p>Upload a clear image for your public doctor profile. JPG, PNG, or WebP up to 4 MB.</p>
      </div>
      <section className="content-card photo-upload">
        <div className="photo-upload-actions">
          <label className="button button-primary">
            <UploadCloud size={17} />
            {busy ? 'Uploading...' : 'Choose image'}
            <input
              hidden
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={busy}
              onChange={(e) => {
                upload(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          <Link className="button button-light" to="/manage-profile">
            Back to full profile
          </Link>
        </div>
        {status && (
          <div className={`notice ${status.type === 'error' ? 'error' : 'success'}`}>
            {status.text}
          </div>
        )}
        {photo && (
          <img
            className="uploaded-photo"
            src={assetUrl(photo)}
            alt="Doctor profile"
          />
        )}
      </section>
    </main>
  );
}
