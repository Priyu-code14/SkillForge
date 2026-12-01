# SkillForge – Career Readiness & Interview Preparation Platform

SkillForge is a full-stack career preparation application that helps users organize their skills and projects, manage a resume, analyze job descriptions, plan preparation goals, and practice interview questions. The application uses a **React frontend** with a **Django REST Framework API** and a Django backend.

<p align="center">
  <strong>React · Django · Django REST Framework · SQLite / MySQL</strong>
</p>

## Overview

SkillForge brings several career-preparation activities together in one application:

- Create an account and select a target career role.
- Record technical skills and proficiency levels.
- Add, edit, and manage personal projects.
- Upload a resume and view information extracted from its contents.
- Add job descriptions and review the skills identified as job requirements.
- Compare job requirements with the skills recorded in a profile.
- Generate and track preparation goals through a career roadmap.
- Browse role-, skill-, and project-related interview questions.
- Record interview practice and confidence information.
- Review career preparation information on the dashboard.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, React Router, Vite, JavaScript, CSS |
| Backend | Python, Django 6.1.1 |
| API | Django REST Framework |
| Database | SQLite by default; MySQL supported through environment variables |
| Resume processing | pdfplumber, pypdfium2, python-docx |
| Development tools | Git, GitHub, npm |

## Application Modules

| Module | Main functionality |
|---|---|
| Accounts | Registration, login, profile and target role |
| Dashboard | Summary of career preparation information |
| Skills | Skill catalog, personal skills and proficiency tracking |
| Projects | Create, view, update and delete projects |
| Resume | Resume upload and extracted resume information |
| Job Analysis | Save job descriptions, identify requirements and view skill matching |
| Roadmap | Generate and track preparation goals associated with job analysis |
| Interview Preparation | Role-, skill- and project-based questions, practice and progress |
| Readiness | Save and review career-readiness snapshots |

## Project Structure

```text
SkillForge/
├── accounts/          # User profile and target-role models
├── api/               # Django REST API, serializers, views and React app serving
├── config/            # Django project settings and URL configuration
├── interviews/        # Interview questions and practice sessions
├── jobs/              # Job analysis and job-skill models
├── projects/          # User project management
├── readiness/         # Career-readiness snapshots
├── roadmap/           # Career preparation goals
├── resume/            # Resume upload and extracted information
├── skills/            # Skills and proficiency models
├── frontend/          # React + Vite application
│   ├── src/            # React components, pages, API client and styles
│   └── dist/           # Production build served by Django
├── manage.py
├── requirements.txt
└── README.md
```

## Getting Started (Windows)

### Prerequisites

Install the following before setting up the project:

- Python compatible with the installed Django version
- Node.js and npm
- Git (to clone the repository)

### 1. Clone the repository

```powershell
git clone https://github.com/Priyu-code14/SkillForge.git
cd SkillForge
```

### 2. Create and activate a virtual environment

```powershell
py -m venv venv
.\venv\Scripts\Activate.ps1
```

If PowerShell blocks script activation, use Command Prompt and run:

```bat
venv\Scripts\activate.bat
```

### 3. Install Python dependencies

```powershell
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

### 4. Configure the database (optional)

By default, the project uses SQLite and creates `db.sqlite3` in the project root. No database configuration is required for a basic local run.

To use MySQL instead, create a database and add a `.env` file in the project root with your own values:

```env
SECRET_KEY=replace-with-a-local-secret-key
DEBUG=True
DB_NAME=your_database_name
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_HOST=localhost
DB_PORT=3306
```

The application reads these values from the environment. `DB_NAME` activates the MySQL configuration; when it is not set, SQLite is used. Do not commit `.env` or share database credentials or secret keys.

### 5. Apply migrations

```powershell
python manage.py migrate
```

### 6. Create an administrator account (optional)

```powershell
python manage.py createsuperuser
```

### 7. Install frontend dependencies and build React

Open a second terminal in the project root, then run:

```powershell
cd frontend
npm install
npm run build
cd ..
```

The production frontend is generated in `frontend/dist/`. Django serves this build under `/app/`.

### 8. Start the Django server

From the project root:

```powershell
python manage.py runserver
```

Open the application:

- React application: http://127.0.0.1:8000/app/
- Django admin: http://127.0.0.1:8000/admin/
- API base path: http://127.0.0.1:8000/api/

## Frontend Development (Vite)

To work on the React interface with Vite's development server and hot reload:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173/. The Vite development server proxies `/api` and `/media` requests to Django at `http://127.0.0.1:8000`, so start Django in another terminal as well.

After frontend changes, create a new production build:

```powershell
npm run build
```

## REST API

The API is mounted under `/api/`. Session authentication is configured in Django REST Framework; most API views require an authenticated user. Registration, login, and CSRF initialization are available without an existing login.

| Area | Endpoint | Methods |
|---|---|---|
| CSRF | `/api/auth/csrf/` | GET |
| Registration | `/api/auth/register/` | POST |
| Login / logout | `/api/auth/login/`, `/api/auth/logout/` | POST |
| Current user | `/api/auth/me/` | GET, PATCH |
| Roles | `/api/roles/` | GET |
| Dashboard | `/api/dashboard/` | GET |
| Skill catalog | `/api/skills/catalog/` | GET |
| User skills | `/api/skills/`, `/api/skills/<id>/` | GET, POST, DELETE |
| Projects | `/api/projects/`, `/api/projects/<id>/` | GET, POST, PUT, DELETE |
| Job analyses | `/api/jobs/`, `/api/jobs/<id>/` | GET, POST, DELETE |
| Re-analyze a job | `/api/jobs/<id>/reanalyze/` | POST |
| Job-skill match | `/api/jobs/<id>/match/` | GET |
| Readiness snapshot | `/api/jobs/<id>/readiness/` | GET, POST |
| Roadmap | `/api/jobs/<id>/roadmap/` | GET, POST |
| Update a goal | `/api/goals/<id>/` | PATCH |
| Interview questions | `/api/interviews/`, `/api/interviews/skills/`, `/api/interviews/projects/` | GET |
| Interview progress | `/api/interviews/progress/` | GET |
| Record practice | `/api/interviews/<id>/practice/` | POST |
| Resume | `/api/resume/` | GET, POST |

The API uses session authentication and CSRF protection. User-specific records are accessed through authenticated API views.

## Useful Development Commands

Run Django's system check:

```powershell
python manage.py check
```

Run the API test suite:

```powershell
python manage.py test api
```

View migration status:

```powershell
python manage.py showmigrations
```

Check for model changes that have not been captured in migrations:

```powershell
python manage.py makemigrations --check
```

## Screenshots

The repository includes the following application screenshots:

| Login | Registration |
|---|---|
| ![Login](1.png) | ![Registration](2.png) |

| Dashboard | Skills |
|---|---|
| ![Dashboard](3.png) | ![Skills](4.png) |

| Projects | Resume |
|---|---|
| ![Projects](5.png) | ![Resume](6.png) |

| Job Analysis | Interview Preparation |
|---|---|
| ![Job Analysis](7.png) | ![Interview Preparation](8.png) |

## Security and Configuration Notes

- Keep `.env` files, secret keys, database credentials and local databases out of source control.
- Set `DEBUG=False`, configure `ALLOWED_HOSTS`, HTTPS/CSRF trusted origins, and a production-grade secret key before deploying.
- Configure persistent storage for uploaded resumes when hosting outside your local machine. A temporary application filesystem may not retain uploads across redeployments.
- The current settings file is configured for local development; production hosting requires separate deployment configuration.

## Current Project Scope

The repository contains a React single-page frontend, Django backend, and REST API for the modules listed above. The current local setup supports SQLite by default and MySQL when configured. Production deployment and hosting-specific configuration should be completed and verified separately before describing the application as live.

## Future Improvements

Potential areas for further development include:

- Expand automated tests across frontend and backend workflows.
- Extend resume parsing and job-skill matching.
- Add more detailed career-readiness visualizations.
- Improve roadmap personalization.
- Add production deployment configuration and persistent file storage.

## Repository

**GitHub:** https://github.com/Priyu-code14/SkillForge

## Author

**Priyadharshini**  
Python Full Stack Developer  
GitHub: https://github.com/Priyu-code14
