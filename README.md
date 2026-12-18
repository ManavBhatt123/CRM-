# Relentra CRM

### Turn Every Relationship Into an Opportunity.

Relentra CRM is a full-stack Customer Relationship Management application designed to help businesses manage customers, leads, sales opportunities, accounts, contacts, tasks and business activities through a centralized platform.

Built with the MERN stack, Relentra CRM provides role-based access control, interactive dashboards, sales pipeline tracking, analytics and a responsive user interface with dark and light themes.

---

## Overview

Managing customer relationships, tracking potential customers and monitoring sales activities can become difficult when information is scattered across different platforms.

Relentra CRM brings these operations together in one centralized workspace.

The application supports three user roles — Admin, Manager and Employee — each with different permissions and data visibility.

The primary objective of this project is to demonstrate the design and development of a practical, role-based full-stack business application.

---

## Features

### 1. Authentication & Authorization
- User registration and login.
- JWT-based authentication.
- Password hashing using bcrypt.
- Protected routes.
- Role-based access control.
- Secure session handling.

### 2. Dashboard & Analytics
- Centralized business dashboard.
- Total leads, accounts, contacts and deals.
- Sales pipeline value.
- Won deal value.
- Task statistics.
- Activity statistics.
- Recent business activities.
- Data visualization and analytics.

### 3. Lead Management
- Create, view, update and delete leads.
- Assign leads to employees.
- Track lead status and progress.
- Search and filter leads.
- Lead ownership and visibility controls.

### 4. Account Management
- Manage business accounts.
- Store company information.
- Track industry, website and contact details.
- Assign account ownership.
- Search and filter accounts.
- View associated business relationships.

### 5. Contact Management
- Manage individual business contacts.
- Store contact information and job titles.
- Link contacts with accounts.
- Assign contact ownership.
- Search and filter contacts.

### 6. Deal Management
- Create and manage sales opportunities.
- Track deal values and currencies.
- Link deals with accounts and contacts.
- Assign deal owners.
- Track sales stages:
  - Qualification
  - Needs Analysis
  - Proposal
  - Negotiation
  - Won
  - Lost
- Monitor expected closing dates.
- Calculate pipeline values.

### 7. Task Management
- Create and assign tasks.
- Track task status and priority.
- Manage deadlines.
- Track task ownership.
- Monitor pending, completed and overdue tasks.

### 8. Activity Management
- Record business activities.
- Track calls, meetings, emails and notes.
- Link activities to leads, contacts, accounts and deals.
- Maintain activity history.
- Track activity ownership and outcomes.

### 9. Search, Filtering & Pagination
- Search across business records.
- Filter records by relevant attributes.
- Paginated data tables.
- Organized record views.

### 10. User Interface
- Modern SaaS dashboard interface.
- Dark and light themes.
- Persistent theme preference.
- Responsive layouts.
- Interactive tables and forms.
- Role-specific navigation.

  flowchart TD
    A[Relentra CRM] --> B[Dashboard]
    A --> C[Lead Management]
    A --> D[Account Management]
    A --> E[Contact Management]
    A --> F[Deal Management]
    A --> G[Task Management]
    A --> H[Activity Management]
    C --> D
    D --> E
    D --> F
    E --> F
    C --> H
    E --> H
    F --> H

---

## User Roles & Permissions

Relentra CRM uses role-based access control (RBAC).

| Feature | Admin | Manager | Employee |
|---|---|---|---|
| Dashboard | Full access | Team access | Own data |
| Leads | Full access | Own/team | Assigned |
| Accounts | Full access | Own/team | Own |
| Contacts | Full access | Own/team | Own |
| Deals | Full access | Own/team | Own |
| Tasks | Full access | Own/team | Assigned/created |
| Activities | Full access | Own/team | Own |
| Create records | Yes | Yes | Module-dependent |
| Edit records | Yes | Yes | Restricted |
| Delete records | Yes | Restricted | No |

Permissions are enforced on the backend rather than relying only on frontend visibility.

---

## Technology Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- React Router DOM
- Axios
- Lucide React
- Recharts

### Backend
- Node.js
- Express.js
- REST API architecture
- JWT
- bcryptjs
- Zod
- Helmet
- CORS
- Express Rate Limit
- Cookie Parser

### Database
- MongoDB
- MongoDB Atlas
- Mongoose

### Development Tools
- Visual Studio Code
- Git
- GitHub
- Postman
- npm

### Deployment
- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas

flowchart TD
    A[React + Vite Frontend] --> B[Axios API Client]
    B --> C[Node.js + Express Backend]
    C --> D[JWT Authentication]
    C --> E[Role-Based Access Control]
    C --> F[Business Logic and Validation]
    F --> G[(MongoDB Atlas)]

---

## Project Architecture

The application follows a client-server architecture.

```text
Relentra-CRM/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   └── ...
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   │   ├── dashboard/
│   │   │   ├── leads/
│   │   │   ├── accounts/
│   │   │   ├── contacts/
│   │   │   ├── deals/
│   │   │   ├── tasks/
│   │   │   └── activities/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── index.css
│   ├── .env.example
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middlewares/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── leads/
│   │   │   ├── accounts/
│   │   │   ├── contacts/
│   │   │   ├── deals/
│   │   │   ├── tasks/
│   │   │   ├── activities/
│   │   │   └── dashboard/
│   │   ├── routes/
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
└── README.md
```

*The tree illustrates the main project organization. Adjust individual paths if your final repository differs.*

---

## Installation & Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git
- MongoDB Atlas account

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Relentra-CRM
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder.

```env
PORT=5000
NODE_ENV=development

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d

CORS_ORIGIN=http://localhost:5173
```

Start the backend:

```bash
npm run dev
```

The backend should run at:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend folder.

```env
VITE_API_URL=http://localhost:5000/api/v1
```

Start the frontend:

```bash
npm run dev
```

The frontend should run at:

```text
http://localhost:5173
```

---

## API Structure

The backend exposes RESTful API endpoints under:

```text
/api/v1
```

| Module | Base Endpoint |
|---|---|
| Health | `/health` |
| Authentication | `/auth` |
| Users | `/users` |
| Leads | `/leads` |
| Accounts | `/accounts` |
| Contacts | `/contacts` |
| Deals | `/deals` |
| Tasks | `/tasks` |
| Activities | `/activities` |
| Dashboard | `/dashboard` |

Protected endpoints require valid authentication.

---

## Security

Security measures implemented in the application include:

- JWT-based authentication.
- Password hashing.
- Protected API routes.
- Backend role-based authorization.
- Request validation using Zod.
- Security headers using Helmet.
- CORS configuration.
- API rate limiting.
- Request body size limits.
- Ownership-based data access.

---

## Screenshots

Add screenshots of your application here after deployment.

Recommended screenshots:

1. Login page.
2. Admin dashboard.
3. Leads management.
4. Accounts management.
5. Contacts management.
6. Deals and sales pipeline.
7. Task management.
8. Activity management.
9. Dark theme.
10. Light theme.

Example:

```md
![Relentra CRM Dashboard](screenshots/dashboard.png)
```

---

## Future Improvements

Potential improvements for future versions:

- Email notifications.
- Advanced reporting and exports.
- Sales forecasting.
- Calendar integration.
- File attachments.
- More advanced analytics.
- AI-powered CRM assistant.

These are planned possibilities, not features currently included.

---

## Learning Outcomes

Through this project, I worked on:

- Full-stack application architecture.
- REST API development.
- Authentication and authorization.
- MongoDB database design.
- Role-based access control.
- Frontend and backend integration.
- API testing and debugging.
- Data filtering and pagination.
- Dashboard analytics.
- Application security.
- UI development and theme management.

---


## License

This project is available under the MIT License. See the `LICENSE` file for details.
