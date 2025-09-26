# OGSM Tracker - Frontend

A comprehensive business management system for tracking Objectives, Goals, Strategies, and Measures (OGSM). Built with vanilla HTML, Tailwind CSS, and JavaScript.

## Features

### 🎯 Core Functionality
- **Authentication System** - Secure login and registration
- **Dashboard Overview** - Key metrics and performance visualization
- **Objectives Management** - Create, edit, and track business objectives
- **Goals Management** - Set measurable goals linked to objectives
- **Strategies Management** - Plan and monitor strategic initiatives
- **Measures Management** - Track KPIs and performance indicators

### 🎨 User Interface
- **Professional Design** - Clean, modern interface with emerald green branding
- **Responsive Layout** - Works seamlessly on desktop and mobile devices
- **Interactive Charts** - Visual progress tracking with Chart.js
- **Advanced Filtering** - Search and filter across all data types
- **Real-time Updates** - Dynamic data updates without page refresh

### 🔧 Technical Features
- **Vanilla JavaScript** - No framework dependencies
- **Tailwind CSS** - Utility-first styling approach
- **API Integration** - Complete REST API integration layer
- **Local Storage** - Client-side data persistence
- **Error Handling** - Comprehensive error management
- **Performance Tracking** - Automated performance calculations

## File Structure

\`\`\`
ogsm-tracker/
├── index.html              # Landing page
├── login.html              # Authentication - Login
├── register.html           # Authentication - Registration
├── dashboard.html          # Main dashboard
├── objectives.html         # Objectives management
├── goals.html              # Goals management
├── strategies.html         # Strategies management
├── measures.html           # Measures/KPIs management
├── js/
│   ├── auth.js             # Authentication logic
│   ├── dashboard.js        # Dashboard functionality
│   ├── objectives.js       # Objectives management
│   ├── goals.js            # Goals management
│   ├── strategies.js       # Strategies management
│   ├── measures.js         # Measures management
│   ├── api.js              # API integration layer
│   ├── config.js           # Application configuration
│   └── utils.js            # Utility functions
└── README.md               # This file
\`\`\`

## Setup Instructions

### 1. Frontend Setup
1. Clone or download the project files
2. Update the API base URL in `js/config.js`:
   \`\`\`javascript
   API: {
     BASE_URL: 'http://your-api-domain.com/api', // Update this
   }
   \`\`\`
3. Serve the files using a web server (required for CORS):
   \`\`\`bash
   # Using Python
   python -m http.server 8000
   
   # Using Node.js (http-server)
   npx http-server
   
   # Using PHP
   php -S localhost:8000
   \`\`\`
4. Access the application at `http://localhost:8000`

### 2. Backend Requirements
This frontend requires a PHP backend API with the following endpoints:

#### Authentication Endpoints
- `POST /auth/login` - User login
- `POST /auth/register` - User registration
- `POST /auth/logout` - User logout
- `GET /auth/me` - Get current user

#### Data Endpoints
- `GET|POST|PUT|DELETE /objectives` - Objectives CRUD
- `GET|POST|PUT|DELETE /goals` - Goals CRUD
- `GET|POST|PUT|DELETE /strategies` - Strategies CRUD
- `GET|POST|PUT|DELETE /measures` - Measures CRUD
- `GET /dashboard/stats` - Dashboard statistics

### 3. Database Schema
The backend should support the following data structure:

#### Users Table
- id, name, email, password, created_at, updated_at

#### Objectives Table
- id, user_id, title, description, status, priority, start_date, end_date, created_at, updated_at

#### Goals Table
- id, user_id, objective_id, title, description, target_value, current_value, unit, status, priority, deadline, created_at, updated_at

#### Strategies Table
- id, user_id, goal_id, title, description, type, budget, status, start_date, end_date, created_at, updated_at

#### Measures Table
- id, user_id, linked_type, linked_id, name, description, unit, frequency, target_value, current_value, alert_threshold, data_source, created_at, updated_at

## Configuration

### API Configuration
Update `js/config.js` to match your backend setup:

\`\`\`javascript
const CONFIG = {
  API: {
    BASE_URL: 'http://your-api-domain.com/api',
    TIMEOUT: 30000,
    RETRY_ATTEMPTS: 3
  },
  // ... other settings
}
\`\`\`

### Environment Detection
The application automatically detects the environment:
- **Development**: Uses `http://localhost/ogsm-tracker-api`
- **Production**: Uses the configured production URL

## Usage

### 1. Authentication
- Navigate to the application
- Register a new account or login with existing credentials
- The system will redirect to the dashboard upon successful authentication

### 2. Managing Data
- **Objectives**: Set high-level business objectives
- **Goals**: Create measurable goals linked to objectives
- **Strategies**: Plan specific strategies to achieve goals
- **Measures**: Track KPIs and performance metrics

### 3. Dashboard
- View key performance indicators
- Monitor progress across all OGSM components
- Access recent activity and alerts

## Browser Support

- Chrome 60+
- Firefox 60+
- Safari 12+
- Edge 79+

## Dependencies

### External Libraries
- **Tailwind CSS** - Utility-first CSS framework
- **Font Awesome** - Icon library
- **Chart.js** - Chart and graph library

### No Build Process Required
This project uses vanilla JavaScript and CDN-hosted libraries, so no build process or package manager is required.

## Security Considerations

- All API calls include authentication tokens
- Passwords are handled securely (hashed on backend)
- XSS protection through proper data sanitization
- CSRF protection via token-based authentication

## Performance Features

- Debounced search inputs
- Lazy loading of data
- Efficient DOM updates
- Local storage caching
- Optimized API calls

## Customization

### Theming
The application uses a consistent emerald green theme. To customize:

1. Update color classes in HTML files
2. Modify the color configuration in `js/config.js`
3. Adjust chart colors in the charts configuration

### Adding Features
The modular structure makes it easy to add new features:

1. Create new HTML pages following the existing pattern
2. Add corresponding JavaScript files
3. Update the navigation in all pages
4. Add new API endpoints to `js/api.js`

## Troubleshooting

### Common Issues

1. **CORS Errors**: Ensure you're serving files through a web server, not opening directly in browser
2. **API Connection**: Verify the API base URL in `js/config.js`
3. **Authentication Issues**: Check that the backend is properly handling JWT tokens
4. **Chart Display**: Ensure Chart.js is loaded before initializing charts

### Debug Mode
Enable debug mode in `js/config.js`:
\`\`\`javascript
APP: {
  DEBUG: true
}
\`\`\`

This will provide additional console logging for troubleshooting.

## License

This project is licensed under the MIT License.

## Support

For support and questions, please refer to the project documentation or contact the development team.
