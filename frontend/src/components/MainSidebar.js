// frontend/src/components/MainSidebar.js

import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/QuizList.css';

const studentSidebarItems = [
    { name: 'Cá nhân', icon: '👤', path: '/user/profile' },
    { name: 'Khám phá đề thi', icon: '🔍', path: '/user/discover' },
    { name: 'Thư viện của tôi', icon: '🏠', path: '/user/library' },
    { name: 'Truy cập gần đây', icon: '🕒', path: '/user/recent' },
    { name: 'Kết quả thi của tôi', icon: '📝', path: '/user/results' },
    { name: 'Lớp của tôi', icon: '🔥', path: '/user/myclass' },
    
];

const MainSidebar = ({ activePath, toggleSidebar }) => {
    const navigate = useNavigate();
    const isActive = (path) => activePath === path;
    
    return (
        <nav className="main-sidebar">
            {studentSidebarItems.map((item, index) => (
                 <a 
                    key={index} 
                    href={item.path} 
                    className={`sidebar-item ${isActive(item.path) ? 'active' : ''} ${item.separate ? 'separated-group' : ''}`}
                    onClick={(e) => {
                        e.preventDefault();
                        navigate(item.path);
                    }}
                >
                    {item.icon} 
                    <span className="sidebar-item-text">{item.name}</span>
                </a>
            ))}
            <div className="copyright-info" style={{padding: '20px', fontSize: '12px', color: '#999', marginTop: 'auto'}}>
                © E-Testing 2025
            </div>

            <div className="sidebar-toggle-container">
                <button 
                    className="sidebar-toggle" 
                    onClick={toggleSidebar}
                >
                    &#9664;
                </button>
            </div>
        </nav>
    );
};

export default MainSidebar;