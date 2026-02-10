import React, { useState, useEffect } from 'react';
import './styles/App.css';
import Login from './components/Login';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import StudentManagement from './components/StudentManagement';
import Attendance from './components/Attendance';
import Reports from './components/Reports';
import StudentDashboard from './components/StudentDashboard';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeSection, setActiveSection] = useState('dashboard');

  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (user) => {
    setCurrentUser(user);
    localStorage.setItem('currentUser', JSON.stringify(user));
    // Set default section based on role
    setActiveSection('dashboard');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUser');
  };

  // Teacher navigation items
  const teacherMenuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'students', label: 'Manage Students', icon: '👥' },
    { id: 'attendance', label: 'Mark Attendance', icon: '✅' },
    { id: 'reports', label: 'View Reports', icon: '📈' },
  ];

  // Student navigation items
  const studentMenuItems = [
    { id: 'dashboard', label: 'My Attendance', icon: '📊' },
  ];

  const renderSection = () => {
    if (currentUser.role === 'student') {
      return <StudentDashboard currentUser={currentUser} />;
    }

    // Teacher sections
    switch (activeSection) {
      case 'dashboard':
        return <Dashboard currentUser={currentUser} />;
      case 'students':
        return <StudentManagement currentUser={currentUser} />;
      case 'attendance':
        return <Attendance currentUser={currentUser} />;
      case 'reports':
        return <Reports currentUser={currentUser} />;
      default:
        return <Dashboard currentUser={currentUser} />;
    }
  };

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  const menuItems = currentUser.role === 'teacher' ? teacherMenuItems : studentMenuItems;

  return (
    <div className="App">
      <Header user={currentUser} onLogout={handleLogout} />
      <div className="main-container">
        <Sidebar 
          activeSection={activeSection} 
          onSectionChange={setActiveSection}
          menuItems={menuItems}
        />
        <div className="content">
          {renderSection()}
        </div>
      </div>
    </div>
  );
}

export default App;