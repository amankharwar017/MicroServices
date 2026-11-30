# Shift Master

A full-stack Shift Management System built using React, TypeScript, Spring Boot Microservices, Spring Cloud, MySQL, Redis, and modern data visualization libraries.

Shift Master provides a centralized platform to manage shifts, maintain shift records, search and filter shift data, monitor shift activity, manage notifications, perform bulk Excel operations, and visualize shift-related analytics through dashboards.

## Live Application

- **Frontend:** https://shift-master-ui.vercel.app/
- **Backend API Gateway:** https://api-gateway-b427.onrender.com
- **GitHub Repository:** https://github.com/amankharwar017/MicroServices

## Features

- JWT-based authentication and role-based access.
- User registration and login.
- Shift creation, updating, searching, filtering, and deletion.
- Server-side pagination, sorting, and filtering for shift records.
- Shift history and audit information.
- Shift dashboard with statistical tiles and graphical analytics.
- Shift creation trends and dashboard count analytics.
- Dashboard drill-down view for detailed shift information.
- Shift notifications and notification read management.
- Master dropdown data for shift-related selections.
- Excel template generation for shift data.
- Bulk shift validation and import support with row-level validation.
- Shift data export support.
- Centralized exception handling and validation.
- Redis-based caching for supported data and operations.
- Centralized configuration and service discovery using Spring Cloud.

## Technology Stack

### Frontend

- React 19
- TypeScript
- Vite
- Material UI
- MUI X Data Grid
- Redux Toolkit
- Axios
- Material React Table
- TanStack React Table
- React Hook Form
- Yup
- Day.js
- Recharts
- ApexCharts
- amCharts
- ExcelJS
- XLSX
- SweetAlert2

### Backend

- Java 21
- Spring Boot
- Spring Cloud
- Spring Cloud Gateway
- Spring Cloud Config
- Netflix Eureka
- Spring Security
- JWT
- OpenFeign
- Spring Data JPA
- Hibernate
- Gradle

### Database and Supporting Technologies

- MySQL
- Redis
- OpenPDF for PDF generation
- Spring Mail for email functionality

### Deployment and Version Control

- Vercel for frontend deployment
- Render for backend microservices
- GitHub

## Architecture

The application follows a microservices architecture. The React frontend communicates with the backend through the API Gateway.

```text
                         React Frontend
                               |
                               v
                         +-------------+
                         | API Gateway |
                         +-------------+
                               |
          +--------------------+--------------------+
          |          |          |         |          |
          v          v          v         v          v
     User Service  Auth      Shift     Master     Common
                   Service   Service   Service    Service
          |          |          |         |          |
          +----------+----------+---------+----------+
                               |
                         +-------------+
                         | MySQL/Redis |
                         +-------------+

                    +-------------------+
                    |   Eureka Server   |
                    +-------------------+
                              |
                    +-------------------+
                    |   Config Server   |
                    +-------------------+
```

## Backend Services

| Service | Responsibility |
|---|---|
| **API Gateway** | Central entry point and request routing |
| **Eureka Server** | Service registration and discovery |
| **Config Server** | Centralized application configuration |
| **Auth Service** | JWT generation and token validation |
| **User Service** | User registration, login, and user management |
| **Shift Service** | Shift management, search, history, dashboard, analytics, and notifications |
| **Master Service** | Shift-related master/dropdown data |
| **Common Service** | Excel template generation and bulk shift validation |

## Dashboard

The Shift Master dashboard provides a centralized view of shift activity and analytics.

- Filter shifts using dashboard filters.
- View total, active, inactive, and night-shift counts.
- View shift creation trends using graphical charts.
- View filtered summary/count analytics.
- Open detailed shift information through the dashboard drill-down view.

## Excel Operations

Shift Master supports Excel-based shift management.

1. Download the Shift Master Excel template.
2. Enter or update shift information in the template.
3. Upload and bulk validate shift records.
4. Receive row-level validation errors for invalid records.
5. Process valid shift records through the application.

## Security

- JWT-based authentication.
- Role-based authorization using Spring Security.
- Protected shift operations based on user roles.
- JWT validation handled by the Auth Service.
- API Gateway acts as the central entry point for backend requests.
- Environment-specific configuration is externalized through the Config Server.
- Production credentials and tokens are not intended to be exposed in the frontend.

## Accessing the Application

1. Open the Shift Master Live Application.
2. Register a new account if required.
3. Log in using the registered credentials.
4. After successful authentication, use the available features according to the assigned role:
   - Shift management
   - Shift search and filtering
   - Dashboard analytics
   - Shift history
   - Notifications
   - Excel template download and bulk validation

The frontend communicates with the deployed backend through the API Gateway.

> **Note:** The backend services are deployed on Render. If a service has been idle, the first request may take some time while the service starts.

## Deployment

The frontend is deployed on Vercel and the backend microservices are deployed on Render.

| Component | Deployment |
|---|---|
| **Frontend** | https://shift-master-ui.vercel.app |
| **API Gateway** | https://api-gateway-b427.onrender.com |
| **Config Server** | https://config-server-2pkz.onrender.com |
| **Eureka Server** | https://eureka-service-0gqf.onrender.com |

## Project Structure

```text
MicroServices/
├── api-gateway/
├── auth-service/
├── common-service/
├── config-server/
├── eureka-server/
├── master-service/
├── shift-backend/
├── user-service/
└── shift-frontend/
    ├── src/
    │   ├── app/
    │   ├── components/
    │   ├── redux/
    │   └── types/
    ├── package.json
    └── vite.config.js
```

## Author

**Aman Kharwar**

B.Tech – Computer Science and Engineering

GitHub: https://github.com/amankharwar017

## License

This project is intended for educational and demonstration purposes unless a separate license is provided.
