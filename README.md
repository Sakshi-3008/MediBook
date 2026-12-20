# MediBook

MediBook is a healthcare appointment platform for patients, doctors, and platform administrators. The frontend uses React 18, TypeScript and Vite; the modular Express API persists data in MongoDB through Mongoose.

## Features

- Patient and doctor registration, login, role-protected routes, patient profile editing, and secure environment-provisioned admin accounts.
- Doctor search by name, specialty, minimum experience and maximum fee; experience/fee sorting and pagination.
- Doctor profile editing, image upload, admin approval, and automatically generated appointment slots.
- Atomic availability claiming, so two patients cannot book the same slot. Failed appointment creation releases the slot.
- Patient appointment history and cancellation; doctors can confirm, reject, and complete their own appointments.
- Admin dashboard with charts, user/doctor/appointment lists, approval and account activation controls.
- TypeScript, Tailwind CSS, Radix UI confirmation dialog, TanStack Query, React Hook Form, Zod, and Recharts integration.
- Responsive React UI with loading, error, and empty states.

## Requirements and setup

Use Node.js 20 or newer and MongoDB Atlas or a local MongoDB instance. From PowerShell in the project root:

```powershell
npm install
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
npm install --prefix backend
npm install --prefix frontend
```

Edit `backend/.env`: set `MONGO_URI` and a long random `JWT_SECRET`. `ADMIN_EMAIL` and `ADMIN_PASSWORD` optionally provision the first admin on startup (only if that email does not already exist). Never commit `.env` files. Set `CLIENT_URL` to the frontend origin if it differs from `http://localhost:5173`. The frontend API URL is configured by `VITE_API_URL`.

Run both services in separate PowerShell terminals:

```powershell
npm run dev --prefix backend
npm run dev --prefix frontend
```

Or run both from the root with `npm run dev` after the root dependencies are installed. The API listens at `http://localhost:5000`; Vite serves the UI at `http://localhost:5173`. Health check: `GET http://localhost:5000/api/health`.

## Project structure

```text
backend/  config, Mongoose models, controllers, routes, auth middleware, server
frontend/ Vite React TypeScript app, pages, reusable UI, auth context, Axios client, Tailwind and responsive styles
```

## Data model

- `User`: name, unique email, hashed password, phone, role, active state.
- `Doctor`: user reference, specialty, qualification, experience, fee, bio, photo, clinic address, and pending/approved/rejected state.
- `Availability`: doctor reference, ISO date, start/end, duration, booked and active flags; unique doctor/date/start index.
- `Appointment`: patient and doctor references, availability reference, date/time, reason and lifecycle status.

## API overview

All routes are under `/api`. Authenticated requests use `Authorization: Bearer <token>`.

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login` | Public (patient/doctor registration only) |
| GET | `/auth/me`; PUT `/auth/profile` | Signed in |
| POST | `/auth/profile-image` (multipart field `image`) | Signed in |
| GET | `/doctors`, `/doctors/:id` | Public |
| PUT | `/doctors/profile`, GET `/doctors/dashboard` | Doctor |
| POST | `/doctors/profile-image` (multipart field `image`) | Doctor |
| POST | `/availability`, GET `/availability/mine`, DELETE `/availability/:id` | Doctor |
| GET | `/availability/:doctorId` | Public |
| POST | `/appointments` | Patient |
| GET | `/appointments/my` | Patient |
| GET | `/appointments/doctor` | Doctor |
| PUT | `/appointments/:id/status` | Owning doctor |
| PUT | `/appointments/:id/cancel` | Owning patient |
| GET | `/admin/dashboard`, `/admin/users`, `/admin/doctors`, `/admin/appointments` | Admin |
| PUT | `/admin/users/:id/status`, `/admin/doctors/:id/status` | Admin |

List doctor results accept `search`, `specialization`, `sort=experience|fee`, `minExperience`, `maxFee`, `page`, and `limit` query parameters.

## Workflows

Doctors register with pending approval, update their professional details, then add future time windows; the API creates individual slots at the selected duration. An admin approves the doctor before their profile and availability become bookable. Patients choose an open slot; the backend atomically claims it before creating a pending appointment and rolls back the claim if creation fails. Doctors can confirm or reject pending requests and complete confirmed visits. Patients can cancel pending or confirmed future visits. Rejected/cancelled appointments release their slot.

## Checks

Run `npm test --prefix backend` for unit tests and isolated MongoDB-backed end-to-end API integration tests (runs against `medibook_automated_test` when `MONGO_URI` is reachable, without modifying primary data). Run `npm run build --prefix frontend` for TypeScript checking and the production Vite build.

## Screenshots

Add screenshots of the landing page, patient booking flow, doctor dashboard, and admin review dashboard here after running the app locally.

## Deployment

- **MongoDB Atlas:** create a database user and allow the Render service to connect; store the connection string only in Render's `MONGO_URI` environment variable.
- **Render:** create a Node web service from `backend` (also described in `backend/render.yaml`). Set `MONGO_URI`, a unique `JWT_SECRET`, `CLIENT_URL` to the deployed Vercel origin, and optional `ADMIN_EMAIL`/`ADMIN_PASSWORD`.
- **Vercel:** import the `frontend` directory, use `npm run build` as the build command and `dist` as output. Set `VITE_API_URL` to the deployed backend's `/api` URL. `frontend/vercel.json` enables SPA route fallback.
- Uploaded images currently use the backend `uploads` directory. Render's local filesystem is ephemeral unless a persistent disk is attached; for durable production photos, use a persistent disk or object storage and update the upload middleware.

## Current MVP scope

Admin account provisioning is environment based. Doctor accounts require approval. Image upload is implemented for local storage, but production deployment needs persistent file storage. Email/SMS notifications, payments, and calendar integration are outside this MVP scope.
