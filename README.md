# CivicSphere

CivicSphere is a society management and portal application designed to streamline operations, security, and finances for residential communities. Built using React (Vite) and Django REST Framework, it integrates the Google Gemini API to provide automated resident assistance and notice generation.

## Features

* **AI Helpdesk:** Powered by Gemini v1.5 Flash to dynamically answer resident queries regarding society rules and amenities.
* **AI Notice Board:** Enables admins to auto-draft community announcements based on keywords and tone.
* **Role-Based Portals:** Dashboards for Admin (pricing, approvals), Resident (billing, facility booking, requests), Security Guard (visitor checks, vehicle RFID scans), and Worker (assigned tasks, leaves).
* **Ledger & Invoicing:** Automates maintenance billing configuration, late-fee penalty audits, and PDF receipt downloads.
* **Operations:** Handles conflict-free amenity booking, shift handover loggers, and guard/worker attendance tracking.

## Technology Stack

* **Frontend:** React, Vite, Axios, React Router, Vanilla CSS
* **Backend:** Python, Django REST Framework, SQLite
* **APIs:** Google Generative AI (Gemini SDK), ReportLab (PDF generator)

## Installation & Setup

### 1. Backend Setup
1. Navigate to backend:
   ```bash
   cd backend
   ```
2. Create and activate virtual environment:
   ```bash
   python -m venv venv
   # Windows:
   .\venv\Scripts\activate
   # macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install django djangorestframework django-cors-headers google-generativeai reportlab
   ```
4. Create a `.env` file in the `backend/` directory:
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   EMAIL_HOST_USER=your_email@gmail.com
   EMAIL_HOST_PASSWORD=your_gmail_app_password
   ```
5. Run migrations and database seed script:
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   python seed.py
   ```
6. Run server:
   ```bash
   python manage.py runserver
   ```

### 2. Frontend Setup
1. Navigate to frontend:
   ```bash
   cd ../frontend
   ```
2. Install packages and start development server:
   ```bash
   npm install
   npm run dev
   ```

## Seeded Login Accounts

* **Admin:** Username- `admin`, Password- `adminpassword`
* **Resident:** Username- `res_a102`, Password- `pass-a102`
* **Security Guard:**
  * **Dayguard:** Username- `guard1`, Password- `dayguard`
  * **Nightguard:** Username- `guard2`, Password- `nightguard`
* **Worker:** Username- `plumber1` (plumbing), Password- `workerpassword`
