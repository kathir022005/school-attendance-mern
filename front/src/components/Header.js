import React from 'react';

const Header = ({ user, onLogout }) => {
  return (
    <header className="header">
      <div className="logo">📚 School Attendance</div>
      <div className="user-info">
        <span>Welcome, {user.name}</span>
        <span>({user.role})</span>
        <button className="btn btn-danger" onClick={onLogout}>
          Logout
        </button>
      </div>
    </header>
  );
};

export default Header;