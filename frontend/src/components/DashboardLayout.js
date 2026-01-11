// frontend/src/components/DashboardLayout.js

import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import MainHeader from './MainHeader';
import MainSidebar from './MainSidebar';
import '../styles/QuizList.css'; // CSS cho layout Dashboard

const DashboardLayout = ({ children }) => {
    const location = useLocation();
    const [isCollapsed, setIsCollapsed] = useState(false);
    
    const toggleSidebar = () => {
        setIsCollapsed(prev => !prev);
    };

    return (
        <div className={isCollapsed ? "eduquiz-dashboard collapsed" : "eduquiz-dashboard"}>
            
            <MainHeader />

            <div className="main-content-area">
                
                <MainSidebar 
                    activePath={location.pathname}
                    toggleSidebar={toggleSidebar}
                />

                <main className="quiz-management-area"> 
                    {children}
                </main>
            </div>
        </div>
    );
};

export default DashboardLayout;