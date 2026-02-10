import React from 'react';

const Sidebar = ({ activeSection, onSectionChange, menuItems = [] }) => {
  return (
    <div className="sidebar">
      {menuItems.map(item => (
        <div
          key={item.id}
          className={`nav-item ${activeSection === item.id ? 'active' : ''}`}
          onClick={() => onSectionChange(item.id)}
        >
          <span>{item.icon}</span>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
};

export default Sidebar;