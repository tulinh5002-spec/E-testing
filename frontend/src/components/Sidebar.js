import React from 'react';
// Cài 'react-icons' (npm install react-icons) để có icon
import { FaHome, FaBookOpen, FaArchive, FaCog } from 'react-icons/fa';

function Sidebar() {
  return (
    <nav className="sidebar">
      <div className="sidebar-logo">
        <a href="#">A</a> {/* Placeholder for logo */ }
      </div>
      <ul className="sidebar-nav">
        <li><a href="#"><FaHome /></a></li>
        <li className="active"><a href="#"><FaBookOpen /></a></li>
        <li><a href="#"><FaArchive /></a></li>
      </ul>
      <div className="sidebar-footer">
        <a href="#"><FaCog /></a>
      </div>
    </nav>
  );
}

export default Sidebar;