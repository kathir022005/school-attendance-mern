import React, { useState } from 'react';
import { authAPI } from '../services/api';
import { showAlert, validateEmail } from '../utils/helpers';

const Login = ({ onLogin }) => {
  const [loginType, setLoginType] = useState('teacher'); // 'teacher' or 'student'
  const [isRegistering, setIsRegistering] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    userClass: '',
    rollNumber: ''
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password) {
      showAlert('Please fill in all fields', 'error');
      return;
    }

    if (!validateEmail(formData.email)) {
      showAlert('Please enter a valid email', 'error');
      return;
    }

    try {
      const response = await authAPI.login(formData.email, formData.password);
      
      // Check if the logged-in user's role matches the selected login type
      if (response.data.user.role !== loginType) {
        showAlert(`Please use ${response.data.user.role} login`, 'error');
        return;
      }
      
      onLogin(response.data.user);
      showAlert('Login successful!', 'success');
    } catch (error) {
      showAlert(error.response?.data?.message || 'Login failed', 'error');
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email || !formData.password) {
      showAlert('Please fill in all fields', 'error');
      return;
    }

    if (!validateEmail(formData.email)) {
      showAlert('Please enter a valid email', 'error');
      return;
    }

    try {
      if (loginType === 'teacher') {
        if (!formData.userClass) {
          showAlert('Please enter class name', 'error');
          return;
        }
        
        await authAPI.registerTeacher(
          formData.name,
          formData.email,
          formData.password,
          formData.userClass
        );
      } else {
        if (!formData.rollNumber) {
          showAlert('Please enter roll number', 'error');
          return;
        }
        // Student registration would be handled by teacher in real scenario
        showAlert('Student registration must be done by teacher', 'error');
        return;
      }
      
      showAlert('Registration successful! Please login.', 'success');
      setIsRegistering(false);
      setFormData({ name: '', email: '', password: '', userClass: '', rollNumber: '' });
    } catch (error) {
      showAlert(error.response?.data?.message || 'Registration failed', 'error');
    }
  };

  return (
    <div className="login-container">
      <div className="login-form">
        <h2 className="login-title">
          {isRegistering ? `Register as ${loginType}` : 'School Attendance System'}
        </h2>
        
        {/* Login Type Selector */}
        {!isRegistering && (
          <div className="form-group">
            <label>Login as:</label>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
              <button
                type="button"
                className={`btn ${loginType === 'teacher' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setLoginType('teacher')}
                style={{ flex: 1 }}
              >
                👨‍🏫 Teacher
              </button>
              <button
                type="button"
                className={`btn ${loginType === 'student' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setLoginType('student')}
                style={{ flex: 1 }}
              >
                👨‍🎓 Student
              </button>
            </div>
          </div>
        )}
        
        <form onSubmit={isRegistering ? handleRegister : handleLogin}>
          {isRegistering && (
            <div className="form-group">
              <label>Full Name:</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder={`Enter ${loginType} name`}
                required
              />
            </div>
          )}
          
          <div className="form-group">
            <label>Email:</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
            />
          </div>
          
          <div className="form-group">
            <label>Password:</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Enter your password"
              required
            />
          </div>
          
          {isRegistering && loginType === 'teacher' && (
            <div className="form-group">
              <label>Class:</label>
              <input
                type="text"
                name="userClass"
                value={formData.userClass}
                onChange={handleChange}
                placeholder="e.g., 10A"
                required
              />
            </div>
          )}
          
          {isRegistering && loginType === 'student' && (
            <div className="form-group">
              <label>Roll Number:</label>
              <input
                type="text"
                name="rollNumber"
                value={formData.rollNumber}
                onChange={handleChange}
                placeholder="Enter roll number"
                required
              />
            </div>
          )}
          
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            {isRegistering ? 'Register' : 'Login'}
          </button>
        </form>
        
        <div style={{ textAlign: 'center', marginTop: '1rem' }}>
          <button 
            className="btn btn-secondary" 
            onClick={() => setIsRegistering(!isRegistering)}
            style={{ width: '100%' }}
          >
            {isRegistering ? 'Back to Login' : `Register as ${loginType}`}
          </button>
        </div>

        <div style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.9rem', color: '#666' }}>

        </div>
      </div>
    </div>
  );
};

export default Login;