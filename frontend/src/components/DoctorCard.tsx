import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { assetUrl } from '../services/api';
import type { Doctor } from '../types';

export default function DoctorCard({ doctor }: { doctor: Doctor }) {
  const name = doctor.userId?.name || 'MediBook doctor';
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const photo = doctor.profileImage || doctor.userId?.profileImage;
  const slotsCount = doctor.availableSlotsCount;

  return (
    <article className="doctor-card">
      <div className="doctor-photo">
        {photo ? <img src={assetUrl(photo)} alt={`Dr. ${name}`} /> : <span>{initials || 'DR'}</span>}
      </div>
      <div className="doctor-info">
        <div className="doctor-title">
          <div>
            <h3>Dr. {name}</h3>
            <p>{doctor.specialization}</p>
          </div>
        </div>
        <p className="doctor-qualification">
          {doctor.qualification} <span>·</span> {doctor.experience} years experience
        </p>
        {doctor.clinicAddress && (
          <p className="doctor-meta-line">
            <MapPin size={13} /> {doctor.clinicAddress}
          </p>
        )}
        {typeof slotsCount === 'number' && (
          <p className={`doctor-meta-line ${slotsCount > 0 ? 'slots-hint' : 'slots-empty'}`}>
            <CalendarDays size={13} />
            {slotsCount > 0
              ? `${slotsCount} available slot${slotsCount === 1 ? '' : 's'}`
              : 'No open slots right now'}
          </p>
        )}
        <div className="doctor-card-bottom">
          <span className="fee">
            ₹{doctor.consultationFee}
            <small> / visit</small>
          </span>
          <Link className="button button-primary small" to={`/doctors/${doctor._id}`}>
            View & book <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}
