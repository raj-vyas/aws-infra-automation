# AWS Infrastructure Automation Platform

A modern, responsive web application for automating AWS EC2 infrastructure deployment with a beautiful UI/UX.

## Features

### 🎨 Modern UI/UX
- **AWS-inspired design** with navy blue (#232F3E) and orange (#FF9900) color scheme
- **Fully responsive** - works perfectly on desktop, tablet, and mobile
- **Dark/Light theme** support with smooth transitions
- **Smooth animations** and hover effects throughout
- **Professional dashboard** with statistics cards and data tables

### 🚀 Infrastructure Management
- **2-3 click deployment** - Simple wizard-based infrastructure creation
- **Real-time status tracking** - Live updates on deployment progress
- **Cost estimation** - See monthly costs before deployment
- **Multi-client support** - Manage infrastructure for multiple clients
- **Instance management** - View, monitor, and destroy EC2 instances

### 🔧 Technical Features
- **React + TypeScript** frontend with modern hooks and context
- **Node.js + Express** backend with JWT authentication
- **MySQL database** for data persistence
- **AWS SDK integration** for real AWS data
- **Responsive Tailwind CSS** styling
- **Professional component architecture**

## Quick Start

### Prerequisites
- Node.js 16+ installed
- MySQL server running
- MySQL user 'raj' with password 'raj' (or update .env files)

### Installation & Setup

1. **Clone and start the application:**
   ```bash
   cd aws-infra-automation
   ./start.sh
   ```

2. **Access the application:**
   - Frontend: http://localhost:5001
   - Backend: http://localhost:5000

3. **Login credentials:**
   - Username: `admin`
   - Password: `admin123`

## Project Structure

```
aws-infra-automation/
├── backend/                 # Node.js Express API
│   ├── config/             # Database configuration
│   ├── middleware/         # Authentication middleware
│   ├── routes/            # API routes
│   ├── services/          # Business logic
│   └── server.js          # Main server file
├── frontend/              # React TypeScript app
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── contexts/      # React contexts
│   │   ├── services/      # API services
│   │   └── types/         # TypeScript types
│   └── public/           # Static files
├── database/             # Database schema
└── start.sh             # Startup script
```

## Key Components

### Frontend Components
- **Login.tsx** - Beautiful login form with AWS branding
- **Layout.tsx** - Responsive sidebar navigation layout
- **Dashboard.tsx** - Main dashboard with statistics and table
- **CreateInfraModal.tsx** - 3-step infrastructure creation wizard
- **MainApp.tsx** - Main application orchestrator

### Backend Services
- **authService** - JWT authentication
- **infrastructureService** - CRUD operations for infrastructure
- **awsService** - AWS metadata and cost estimation

## Features in Detail

### 🎯 Dashboard
- **Statistics cards** showing total, active, pending, and failed instances
- **Responsive data table** with sortable columns
- **Status badges** with color coding
- **Real-time refresh** functionality
- **Mobile-optimized** layout

### 🛠️ Infrastructure Creation
- **Step 1:** Client information and region selection
- **Step 2:** OS selection and instance type configuration
- **Step 3:** Review and cost estimation before deployment
- **Form validation** with helpful error messages
- **Cost preview** with free tier indicators

### 📱 Responsive Design
- **Mobile-first** approach with collapsible sidebar
- **Touch-friendly** buttons and interactions
- **Optimized layouts** for all screen sizes
- **Smooth animations** and transitions

### 🎨 UI/UX Excellence
- **AWS color scheme** throughout the application
- **Consistent spacing** and typography
- **Hover effects** and micro-interactions
- **Loading states** and error handling
- **Professional iconography** using Lucide React

## Technology Stack

- **Frontend:** React 18, TypeScript, Tailwind CSS, Lucide React
- **Backend:** Node.js, Express, MySQL2, JWT, bcryptjs
- **Database:** MySQL with normalized schema
- **Styling:** Tailwind CSS with custom AWS color palette
- **Icons:** Lucide React for consistent iconography

## Development

### Backend Development
```bash
cd backend
npm install
npm run dev  # Uses nodemon for auto-restart
```

### Frontend Development
```bash
cd frontend
npm install
npm start    # React development server
```

### Database Setup
The database is automatically created when you run `./start.sh`. Manual setup:
```bash
mysql -u raj -praj < database/schema.sql
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login

### Infrastructure
- `GET /api/infrastructure` - Get all infrastructure
- `POST /api/infrastructure` - Create new infrastructure
- `DELETE /api/infrastructure/:id` - Destroy infrastructure
- `GET /api/infrastructure/aws-data` - Get AWS metadata
- `POST /api/infrastructure/estimate-cost` - Estimate costs

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

---

**Built with ❤️ for modern AWS infrastructure automation**