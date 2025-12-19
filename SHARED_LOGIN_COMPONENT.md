# Shared Login Component Guide

This guide explains how to use the LoginPage component in other projects.

## Files Needed

1. **LoginPage.jsx** - The main login component
2. **Dependencies** - Required npm packages

## Installation Steps

### 1. Copy the LoginPage Component

Copy `src/components/LoginPage.jsx` to your other project's components folder.

### 2. Install Required Dependencies

In your other project, run:

```bash
npm install axios react-router-dom @heroicons/react
```

### 3. Update Your App.js

Here's an example of how to integrate it:

```javascript
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import LoginPage from './components/LoginPage';
import YourMainComponent from './components/YourMainComponent';
import './App.css';

function AppContent() {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is already logged in
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (error) {
        console.error('Error parsing saved user:', error);
        localStorage.removeItem('user');
      }
    }
    setIsLoading(false);
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
    navigate('/dashboard'); // Change this to your desired route
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
    navigate('/');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="App">
      <Routes>
        {/* Login page as main page */}
        <Route 
          path="/" 
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <LoginPage 
                onLogin={handleLogin} 
                redirectPath="/dashboard" // Change to your desired route
                apiBaseUrl="https://backendaab.in/aabuilderDash/api"
                logo={null} // Optional: import your logo image
              />
            )
          } 
        />
        
        {/* Protected route */}
        <Route 
          path="/dashboard" 
          element={
            user ? (
              <YourMainComponent user={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/" replace />
            )
          } 
        />
      </Routes>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
```

## LoginPage Props

The LoginPage component accepts the following props:

- **onLogin** (required): Function called when user successfully logs in
  - Receives user data object: `{ username, userImage, position, email, userRoles, userId }`

- **redirectPath** (optional): Path to redirect after login (default: `/purchase-order`)
  - Example: `redirectPath="/dashboard"`

- **apiBaseUrl** (optional): Base URL for API calls (default: `https://backendaab.in/aabuilderDash/api`)
  - Example: `apiBaseUrl="https://your-api.com/api"`

- **logo** (optional): Logo image source
  - Example: `logo={require('./assets/logo.png')}`

## Usage Example

```javascript
<LoginPage 
  onLogin={(userData) => {
    console.log('User logged in:', userData);
    // Handle login logic
  }}
  redirectPath="/dashboard"
  apiBaseUrl="https://backendaab.in/aabuilderDash/api"
  logo={logoImage}
/>
```

## Features

- ✅ Login and Registration
- ✅ Password visibility toggle
- ✅ Profile image upload
- ✅ Admin credentials for registration
- ✅ Auto-refresh user data every 10 seconds
- ✅ Error handling
- ✅ User session persistence (localStorage)
- ✅ Configurable API endpoints
- ✅ Configurable redirect paths

## API Endpoints Used

- `POST /api/login` - User login
- `POST /api/sign-in` - User registration
- `GET /api/user/id/:id` - Get user data by ID

## Notes

- User data is stored in localStorage with key `'user'`
- The component automatically refreshes user data every 10 seconds
- Make sure your API endpoints match the expected format

