// frontend/src/components/MainHeader.js

import React from 'react';
import { useNavigate } from 'react-router-dom';
import UserDropdown from './UserDropdown'; 
import logo from '../images/talenthub-logo.png'; 
import '../styles/MainHeader.css';
const MainHeader = () => {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    return (
        <header className="main-header">
            <div className="header-branding">
                <img src={logo} alt="E-Testing Logo" className="header-logo" />
            </div>
            
            <div className="header-actions">
                <UserDropdown onLogout={handleLogout} /> 
            </div>
        </header>
    );
};

export default MainHeader;