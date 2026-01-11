// frontend/src/components/UserDropdown.js (Đã SỬA ĐỔI)

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/UserDropdown.css'; 

const dropdownItems = [
    { name: 'Tài khoản của tôi', icon: '👤', path: '/user/profile' },
    { name: 'Chế độ tối', icon: '🌙', action: 'toggleDarkMode', separate: true },
    { name: 'Refresh', icon: '🔄', action: 'refreshPage' },
];

// Hàm lấy tên người dùng ưu tiên trường full_name
const getInitialFullName = () => {
    const userString = localStorage.getItem('user');
    if (userString) {
        try {
            const user = JSON.parse(userString);
            
            // ✅ Đã sửa: Tìm kiếm user.full_name (snake_case)
            return user.full_name 
                || user.username
                || user.email 
                || 'Người dùng'; 
        } catch (e) {
            console.error("Lỗi khi parse user từ localStorage:", e);
            return 'Người dùng';
        }
    }
    return 'Người dùng'; 
};

const UserDropdown = ({ onLogout }) => { 
    const navigate = useNavigate();
    // Dùng useState để lấy tên người dùng từ localStorage chỉ một lần
    const [userName, setUserName] = useState(getInitialFullName); 

    const handleAction = (item) => {
        if (item.path) {
            navigate(item.path);
        } else if (item.action === 'toggleDarkMode') {
            console.log("Chuyển đổi chế độ tối...");
            alert("Tính năng đang được phát triển!"); 
        } else if (item.action === 'refreshPage') {
            window.location.reload();
        }
    };
    
    const handleLogoutClick = () => {
        if (onLogout) {
            onLogout();
        } else {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            navigate('/login');
        }
    };

    return (
        <div className="user-dropdown-container user-hover-trigger"> 
            <button 
                className="header-profile-toggle" 
            >
                <span className="user-icon">👤</span> 
                {/* Hiển thị userName (lấy từ full_name) */}
                {userName}
            </button>
            
            <div className="dropdown-menu-content">
                <div className="dropdown-header">
                    {/* Hiển thị userName trong dropdown header */}
                    <p className="user-full-name">{userName}</p> 
                    <p className="user-role">Học sinh/Sinh viên</p>
                </div>
                
                <ul className="dropdown-items-list">
                    {dropdownItems.map((item, index) => (
                        <li 
                            key={index} 
                            className={`dropdown-item ${item.separate ? 'separated' : ''}`}
                            onClick={() => handleAction(item)}
                        >
                            <span className="item-icon">{item.icon}</span>
                            <span className="item-name">{item.name}</span>
                        </li>
                    ))}
                </ul>
                
                <div className="dropdown-logout" onClick={handleLogoutClick}>
                     <span className="item-icon">➡️</span>
                     <span className="item-name">Đăng xuất</span>
                </div>
            </div>
        </div>
    );
};

export default UserDropdown;