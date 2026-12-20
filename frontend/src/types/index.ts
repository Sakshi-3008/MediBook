export type UserRole = 'patient' | 'doctor' | 'admin';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type AppointmentStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'completed';

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  profileImage?: string;
  role: UserRole;
  isActive?: boolean;
  createdAt?: string;
}

export interface Doctor {
  _id: string;
  userId: User;
  specialization: string;
  qualification: string;
  experience: number;
  consultationFee: number;
  bio: string;
  clinicAddress?: string;
  approvalStatus: ApprovalStatus;
  profileImage?: string;
  availableSlotsCount?: number;
  createdAt?: string;
}

export interface AvailabilitySlot {
  _id: string;
  doctorId: string;
  date: string;
  startTime: string;
  endTime: string;
  slotDuration: number;
  isBooked: boolean;
  isActive: boolean;
  appointment?: {
    _id: string;
    status: AppointmentStatus;
    reason?: string;
    patientName: string;
    patientPhone?: string;
  } | null;
}

export interface Appointment {
  _id: string;
  patientId: User;
  doctorId: Doctor;
  availabilityId: string;
  appointmentDate: string;
  appointmentTime: string;
  endTime: string;
  reason: string;
  status: AppointmentStatus;
  createdAt?: string;
}

export interface AdminDashboardStats {
  users: number;
  patients: number;
  doctors: number;
  pendingDoctors: number;
  approvedDoctors: number;
  rejectedDoctors: number;
  appointments: number;
  appointmentStatuses: Record<AppointmentStatus, number>;
}
