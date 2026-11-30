# AirBooking - Full Stack Flight Booking Platform

A full-stack flight booking platform built with **Django / Django REST Framework** and **React (Vite)** featuring admin user approval workflows, JWT authentication, Celery activation emails, flight search & booking, and real-time flight status updates.

## Features
- **Custom User & Approval Workflow:** Users register with `pending` status and can log in only after admin approval.
- **Celery Email Notifications:** Sends account activation email on admin approval.
- **JWT Authentication:** Access + Refresh token authentication via Simple JWT.
- **Flight Search & Booking:** Filter flights by airport, date, and seat availability; reserve seats with atomic transactions and simulated payment.
- **My Trips:** View booking confirmations, track live flight status (AirLabs / OpenSky Network fallback), and cancel bookings.
- **Admin Dashboard:** Approve/reject pending users, create/edit flights, update flight status (`On-time` / `Delayed` / `Cancelled`), and monitor booking statistics.

---

## Setup Instructions

### 1. Backend (Django / DRF)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

*(Optional — run Celery worker with Redis on Windows)*:
```powershell
# Set CELERY_TASK_ALWAYS_EAGER=False in environment, then run:
celery -A config worker --pool=solo -l info
```

### 2. Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```

App runs at `http://localhost:5173` and connects to Django API at `http://127.0.0.1:8000/api`.

---

## Admin Credentials for Testing
- **Admin Login URL:** `http://localhost:5173/login`
- **Username:** `<your-admin-username>`
- **Password:** `<your-admin-password>`

---

## API Documentation

### Authentication
| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/auth/register/` | Register new user (`pending`) | Public |
| POST | `/api/auth/login/` | Login & get JWT (approved users only) | Public |
| POST | `/api/auth/token/refresh/` | Refresh JWT access token | Authenticated |
| GET | `/api/auth/me/` | Get current user profile | Authenticated |

### Flights
| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/flights/search/` | Search & filter flights (`airport`, `date`, `available`, `min_seats`) | Authenticated |
| GET | `/api/flights/{id}/` | Flight details | Authenticated |
| GET | `/api/flights/{id}/live-status/` | Real-time status (AirLabs / OpenSky fallback) | Authenticated |

### Bookings
| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/bookings/` | Create booking & simulate payment | Authenticated |
| GET | `/api/bookings/` | List current user's trips | Authenticated |
| GET | `/api/bookings/{id}/` | Booking details | Authenticated |
| POST | `/api/bookings/{id}/cancel/` | Cancel booking & restore seats | Authenticated |

### Admin
| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/admin/users/pending/` | List pending users | Admin |
| POST | `/api/admin/users/{id}/approve/` | Approve or reject user (`action`) | Admin |
| GET / POST | `/api/admin/flights/` | List or create flights | Admin |
| PUT | `/api/admin/flights/{id}/` | Edit flight details | Admin |
| PUT | `/api/admin/flights/{id}/status/` | Update flight status | Admin |
| GET | `/api/admin/stats/` | Booking & revenue statistics | Admin |