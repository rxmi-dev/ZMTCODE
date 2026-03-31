\# Zero Mumu Tax - NTA 2025 Tax Calculator



A comprehensive tax calculation and business tracking app for Nigerian taxpayers, fully compliant with the Nigeria Tax Act 2025 (NTA 2025).



\---



\## Features



\### Free Features (No Login Required)

\- \*\*Personal Income Tax (PIT) Calculator\*\* - Calculate your annual tax using NTA 2025 progressive tax bands

\- \*\*NRS Tax Guidance\*\* - Learn about deadlines, penalties, and filing requirements



\### Premium Features (Requires Credits)

\- \*\*Company Income Tax (CIT) Calculator\*\* - Calculate CIT with capital allowances (4 credits)

\- \*\*VAT Calculator\*\* - Calculate Value Added Tax at 7.5% (3 credits)

\- \*\*Withholding Tax (WHT) Finder\*\* - Find correct WHT rates for different transactions (3 credits)

\- \*\*Rent Relief Calculator\*\* - Claim up to ₦500,000 rent relief (3 credits)

\- \*\*Daily Business Tracker\*\* - Track daily sales/expenses, get tax projections (2-5 credits)

\- \*\*Multi-Year Tracking\*\* - Compare tax across multiple years (7 credits)

\- \*\*Export Reports\*\* - Generate Excel/PDF reports for filing (4-5 credits)

\- \*\*NRS Form Pre-fill\*\* - Generate pre-filled tax forms (3 credits)

\- \*\*Tax Optimization Tips\*\* - Personalized savings recommendations (5 credits)



\---



\## Tech Stack



\### Backend

\- Python 3.10+

\- Flask (web framework)

\- SQLAlchemy (ORM)

\- JWT Authentication

\- Flask-Migrate (database migrations)

\- SQLite (development) / PostgreSQL (production)

\- Google OAuth 2.0



\### Frontend

\- React 18

\- Vite (build tool)

\- Tailwind CSS

\- Axios (HTTP client)

\- React Router v6



\---



\## Prerequisites



\- Python 3.10 or higher

\- Node.js 18 or higher

\- npm or yarn

\- Git

\- Google Cloud Platform account (for OAuth credentials)



\---



\## Quick Start Guide



==================================================================================================



\### 1. Clone the Repository



```bash

git clone <your-repo-url>

cd ZMT-NEW-LAYOUT\_WORKING\_GIT


==================================================================================================


2. Backend Setup



cd backend-NL



\# Copy environment template

cp .env.example .env



\# Install Python dependencies

pip install -r requirements.txt



\# Create database tables

python -c "from app import create\_app; from app.extensions import db; app = create\_app('development'); with app.app\_context(): db.create\_all(); print('Database created')"



\# Start the backend server

python run.py

Backend will run at: http://localhost:10000



==================================================================================================



3\. Frontend Setup

Open a new terminal:



cd frontend-NL



\# Copy environment template

cp .env.example .env



\# Install Node dependencies

npm install



\# Start the frontend dev server

npm run dev

Frontend will run at: http://localhost:5173



==================================================================================================



4\. Access the Application

Open your browser: http://localhost:5173



Backend API: http://localhost:10000



Health check: http://localhost:10000/health



================================================================================================



Environment Variables


Backend (backend-NL/.env)

Create this file by copying .env.example and fill in your values:



Variable	Description	        Example

FLASK\_ENV	Environment mode	development

SECRET\_KEY	Flask secret key	your-secret-key-here

JWT\_SECRET\_KEY	JWT signing key	        your-jwt-secret-key

GOOGLE\_CLIENT\_ID	Google OAuth client ID	xxx.apps.googleusercontent.com

GOOGLE\_CLIENT\_SECRET	Google OAuth secret	GOCSPX-xxx

DATABASE\_URL	Database connection	sqlite:///tax\_app\_dev.db

CORS\_ORIGINS	Allowed frontend URLs	http://localhost:5173

==================================================================================================


Frontend (frontend-NL/.env)

Variable	        Description	             Example

VITE\_GOOGLE\_CLIENT\_ID	Google OAuth client ID	     xxx.apps.googleusercontent.com

VITE\_API\_URL     	Backend API URL	             http://localhost:10000

==================================================================================================

Google OAuth Setup

To enable Google login, you need to create OAuth credentials:



Go to Google Cloud Console



Create a new project or select existing



Enable the Google+ API and People API



Go to Credentials → Create Credentials → OAuth client ID



Select Web application



Add these Authorized JavaScript origins:



http://localhost:5173



http://localhost:5174



Add these Authorized redirect URIs:



http://localhost:5173



http://localhost:5174



http://localhost:10000



Copy the Client ID and Client Secret



Add them to both .env files (backend and frontend)

==================================================================================================
Folder Structure

ZMT-NEW-LAYOUT\_WORKING\_GIT/

│

├── backend-NL/                 # Flask backend

│   ├── app/

│   │   ├── \_\_init\_\_.py         # Flask app factory

│   │   ├── config.py           # Configuration classes

│   │   ├── extensions.py       # Flask extensions

│   │   ├── models/             # Database models

│   │   │   ├── user.py

│   │   │   ├── calculation.py

│   │   │   ├── credit.py

│   │   │   └── daily\_entry.py

│   │   ├── routes/             # API endpoints

│   │   │   ├── auth.py         # Google auth, JWT

│   │   │   ├── daily.py        # Daily entry tracking

│   │   │   ├── credits.py      # Credit management

│   │   │   └── calculations.py # Saved calculations

│   │   ├── services/           # Business logic

│   │   │   └── tax\_calculations.py

│   │   ├── schemas/            # Marshmallow schemas

│   │   └── utils/              # Helper functions

│   ├── migrations/             # Alembic migrations

│   ├── tests/                  # Unit tests

│   ├── .env.example            # Environment template

│   ├── requirements.txt        # Python dependencies

│   └── run.py                  # Entry point

│

├── frontend-NL/                # React frontend

│   ├── src/

│   │   ├── components/         # React components

│   │   │   ├── Calculators/    # Tax calculators

│   │   │   ├── DailyTracker/   # Daily entry modal

│   │   │   ├── Auth/           # Login/profile

│   │   │   └── common/         # Shared components

│   │   ├── contexts/           # React context

│   │   │   └── AuthContext.jsx # Authentication state

│   │   ├── hooks/              # Custom hooks

│   │   ├── utils/              # Utilities

│   │   │   ├── api.js          # Axios config

│   │   │   └── formatters.js   # Currency formatting

│   │   ├── App.jsx             # Main component

│   │   └── main.jsx            # Entry point

│   ├── tests/                  # Unit tests

│   ├── .env.example            # Environment template

│   ├── package.json            # Node dependencies

│   └── vite.config.js          # Vite config

│

├── run\_tests.py                # Optional test runner

└── README.md                   # This file



==================================================================================================



API Endpoints



Public Endpoints (No Auth)



Method	Endpoint	        Description

GET	/health	Health check

POST	/api/v1/calculate/pit	PIT calculation (free)

GET	/api/nrs/deadlines	Tax deadlines

GET	/api/nrs/rates	Tax rates

==================================================================================================

Authentication



Method	Endpoint	        Description

POST	/api/auth/google	Google OAuth login

POST	/api/auth/refresh	Refresh JWT token

POST	/api/auth/logout	Logout

GET	/api/auth/me	        Get current user

PUT	/api/auth/profile	Update profile

DELETE	/api/auth/delete	Delete account

==================================================================================================

Daily Entry (Requires JWT)



Method	Endpoint	        Description

POST	/api/daily/review	Review entry (3 credits)

POST	/api/daily/summary	Save entry (2 credits)

GET	/api/daily/dashboard	Get stats

GET	/api/daily/month	Month data

DELETE	/api/daily/delete/<date>	Delete entry

==================================================================================================

Credits (Requires JWT)



Method	Endpoint	        Description

GET	/api/credits/balance	Get balance

POST	/api/credits/purchase	Purchase credits

GET	/api/credits/history	Transaction history



==================================================================================================



Common Issues \& Solutions



1\. Backend won't start - "table credit\_packs already exists"

This is a normal warning. The tables already exist from previous runs. You can ignore it.



2\. Frontend shows "Backend Connection Issue"

Make sure the backend is running on port 10000. Run cd backend-NL \&\& python run.py



3\. Google login fails with 500 error

Check that GOOGLE\_CLIENT\_ID and GOOGLE\_CLIENT\_SECRET are correct in both .env files



Verify http://localhost:5173 is in Authorized JavaScript origins in Google Cloud Console



Restart both servers after updating .env files



4\. Token expired or session loop

Clear browser localStorage and cookies



Log out and log back in



Check that JWT\_ACCESS\_TOKEN\_EXPIRES in config.py is set to at least 15 minutes



5\. CSRF errors on POST requests

The API endpoints use JWT tokens instead of CSRF. If you see CSRF errors, make sure @csrf.exempt is added to the endpoint or disable CSRF globally in development config.



==================================================================================================

Credits \& Acknowledgments

Nigeria Tax Act 2025 (NTA 2025) for tax bands and regulations



Google OAuth for authentication



Flask and React communities for excellent documentation



==================================================================================================



Disclaimer



Zero Mumu Tax is a tax estimation tool only. We do not provide legal, accounting, or tax advice. All calculations are estimates based on publicly available information. You should consult a qualified tax professional before making any decisions based on our calculations.



We are not affiliated with, endorsed by, or acting on behalf of the Nigeria Revenue Service (NRS) or any Nigerian government agency.



==================================================================================================



License



© 2026 Zero Mumu Tax. All rights reserved.

