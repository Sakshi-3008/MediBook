import { CalendarDays, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { isFutureClinicSlot } from '../services/api';
import type { Appointment } from '../types';
import { ConfirmDialog } from './ui/ConfirmDialog';

interface AppointmentListProps {
  appointments: Appointment[];
  doctor?: boolean;
  busyId?: string | null;
  onAction?: (id: string, status: 'confirmed' | 'rejected' | 'completed') => Promise<void> | void;
  onCancel?: (id: string) => Promise<void> | void;
}

export default function AppointmentList({
  appointments = [],
  doctor = false,
  busyId = null,
  onAction,
  onCancel
}: AppointmentListProps) {
  if (!appointments.length) {
    return (
      <div className="empty-panel">
        <span className="empty-icon">
          <CalendarDays />
        </span>
        <h3>No appointments to show</h3>
        <p>
          {doctor
            ? 'Matching patient requests and visits will appear here.'
            : 'When you book a visit, you will see it here.'}
        </p>
        {!doctor && (
          <Link className="button button-primary" to="/doctors">
            Browse doctors
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="appointment-list">
      {appointments.map((appt) => {
        const isBusy = busyId === appt._id;
        const isCancellable =
          !doctor &&
          ['pending', 'confirmed'].includes(appt.status) &&
          isFutureClinicSlot(appt.appointmentDate, appt.appointmentTime);

        return (
          <article className="appointment-row" key={appt._id}>
            <span className="appt-icon">
              <CalendarDays />
            </span>
            <div className="appt-main">
              <b>
                {doctor
                  ? appt.patientId?.name || 'Patient'
                  : `Dr. ${appt.doctorId?.userId?.name || 'Doctor'}`}
              </b>
              {doctor && appt.patientId?.phone && (
                <small className="appt-inline-meta">
                  <Phone size={12} /> {appt.patientId.phone}
                </small>
              )}
              {!doctor && (
                <small>
                  {appt.doctorId?.specialization || 'Doctor'}
                  {appt.doctorId?.clinicAddress ? (
                    <>
                      {' · '}
                      <MapPin size={11} style={{ display: 'inline', verticalAlign: '-1px' }} />{' '}
                      {appt.doctorId.clinicAddress}
                    </>
                  ) : null}
                </small>
              )}
              <span>
                {appt.appointmentDate} · {appt.appointmentTime} – {appt.endTime}
              </span>
              <small>{appt.reason || 'General consultation'}</small>
            </div>

            <span className={`status status-${appt.status}`}>{appt.status}</span>

            {doctor && appt.status === 'pending' && (
              <div className="appt-actions">
                <button
                  type="button"
                  className="button button-light small"
                  disabled={isBusy}
                  onClick={() => onAction?.(appt._id, 'rejected')}
                >
                  Decline
                </button>
                <button
                  type="button"
                  className="button button-primary small"
                  disabled={isBusy}
                  onClick={() => onAction?.(appt._id, 'confirmed')}
                >
                  Accept
                </button>
              </div>
            )}

            {doctor && appt.status === 'confirmed' && (
              <div className="appt-actions">
                <button
                  type="button"
                  className="button button-primary small"
                  disabled={isBusy}
                  onClick={() => onAction?.(appt._id, 'completed')}
                >
                  Complete
                </button>
              </div>
            )}

            {isCancellable && (
              <div className="appt-actions">
                <ConfirmDialog
                  trigger={
                    <button type="button" className="button button-light small" disabled={isBusy}>
                      Cancel appointment
                    </button>
                  }
                  title="Cancel this appointment?"
                  description="The appointment will be marked cancelled and the time slot will become available for booking again."
                  confirmLabel="Cancel appointment"
                  cancelLabel="Keep appointment"
                  onConfirm={() => onCancel?.(appt._id)}
                />
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
