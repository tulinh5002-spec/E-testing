import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import '../pages/styles/QuizList.teacher.css';
import './styles/QuizLeaderboard.css';
import logo from '../assets/image/E.png';
import defaultAvatar from '../assets/image/avata.avif';

import { FaCrown, FaShareAlt, FaChalkboardTeacher, FaTrophy } from 'react-icons/fa';
import { BiLeftArrowAlt } from "react-icons/bi";

// Sidebar Menu
const sidebarItems = [
    { name: 'Cá nhân', icon: '👤', path: '/teacher/profile' },
    { name: 'Khám phá đề thi', icon: '🔍' },
    {
        name: 'Quản lý', icon: '⚙️', subItems: [
            { name: 'Bài tập', icon: '📝', path: '/teacher/exercises', active: false },
            { name: 'Đề thi', icon: '📄', active: true },
            { name: 'Lớp học', icon: <FaChalkboardTeacher />, active: false },
            { name: 'Cài đặt', icon: '🔧' },
        ]
    },
];

// Component chính: Nhận prop isEmbedded và filterByEmails
const QuizLeaderboard = ({ quizIdProp, isEmbedded = false, filterByEmails = null }) => {

    const params = useParams();
    // Nếu nhúng thì dùng quizIdProp, không thì lấy từ URL params
    const id = quizIdProp || params.id;

    const navigate = useNavigate();
    const [user, setUser] = useState({ fullName: 'Người dùng', avatar: defaultAvatar });
    const [data, setData] = useState(null); // Dữ liệu hiển thị (sau khi lọc)
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchUserInfo();
        fetchLeaderboard();
    }, [id, filterByEmails]); // Reload khi ID hoặc bộ lọc thay đổi

    const fetchUserInfo = async () => {
        try {
            const res = await api.get('/auth/check', { withCredentials: true });
            if (res.data?.isAuthenticated) {
                setUser({ fullName: res.data.user.full_name || "Người dùng", avatar: res.data.user.avatar || defaultAvatar });
            }
        } catch (error) { console.error(error); }
    };

    const fetchLeaderboard = async () => {
        if (!id) return;
        try {
            const res = await api.get(`/quizzes/${id}/leaderboard`, { withCredentials: true });
            if (res.data.success) {
                let finalData = res.data.data;

                // --- LOGIC LỌC THEO LỚP ---
                if (filterByEmails && filterByEmails.length > 0) {
                    const emailSet = new Set(filterByEmails);

                    // Lọc danh sách xếp hạng
                    const filteredLeaderboard = finalData.leaderboard.filter(student =>
                        emailSet.has(student.email)
                    );

                    // Cập nhật lại data
                    finalData = {
                        ...finalData,
                        leaderboard: filteredLeaderboard
                    };
                }

                setData(finalData);
            }
        } catch (error) {
            console.error("Lỗi:", error);
            if (error.response && error.response.status === 401) alert("Phiên đăng nhập hết hạn.");
        } finally {
            setLoading(false);
        }
    };

    const formatDuration = (sec) => sec ? `${sec} giây` : "0s";

    if (loading) return <div style={{ padding: 40 }}>Đang tải bảng xếp hạng...</div>;

    // Render Empty State
    const renderEmptyState = () => (
        <div className="empty-state-lb" style={{ textAlign: 'center', padding: '40px' }}>
            <FaTrophy size={50} color="#ccc" />
            <h3>Chưa có bảng xếp hạng {isEmbedded ? "cho lớp học này" : ""}</h3>
            <p>Chưa có học sinh nào hoàn thành bài thi này.</p>
            {!isEmbedded && (
                <button className="btn-back-link" onClick={() => navigate(`/quiz/detail/${id}`)} style={{ justifyContent: 'center', marginTop: '15px' }}>
                    <BiLeftArrowAlt /> Quay lại
                </button>
            )}
        </div>
    );

    if (!data || !data.leaderboard || data.leaderboard.length === 0) {
        if (isEmbedded) return renderEmptyState();
        return (
            <div className="eduquiz-dashboard">
                <header className="main-header"><div className="header-branding"><img src={logo} alt="Logo" className="header-logo" /><span className="user-name-display">{user.fullName}</span></div><div className="header-actions"><img src={user.avatar} alt="Avatar" className="header-avatar" onError={(e) => e.target.src = defaultAvatar} /></div></header>
                <div className="main-content-area">
                    <nav className="main-sidebar">{sidebarItems.map((item, index) => (<div key={index} className="sidebar-item-group"><div className={`sidebar-item ${item.subItems ? 'parent' : ''}`}>{item.icon} {item.name}</div></div>))}</nav>
                    <main className="leaderboard-main-scroll">{renderEmptyState()}</main>
                </div>
            </div>
        );
    }

    const { quizTitle, leaderboard } = data;
    const top1 = leaderboard[0];
    const top2 = leaderboard[1];
    const top3 = leaderboard[2];

    // --- PHẦN NỘI DUNG CHÍNH (CONTENT) ---
    const renderContent = () => (
        <>
            <div className="lb-header">
                <div className="lb-title-group">
                    {/* Chỉ hiện nút Back khi không nhúng */}
                    {!isEmbedded && (
                        <button onClick={() => navigate(`/quiz/detail/${id}`)} className="btn-back-link">
                            <BiLeftArrowAlt /> Quay lại
                        </button>
                    )}
                    <h2>
                        Bảng xếp hạng {filterByEmails && filterByEmails.length > 0 ? "(Lớp học)" : ""}
                    </h2>
                    <span className="badge-count">{leaderboard.length} Thí sinh</span>
                </div>
                <button className="btn-share"><FaShareAlt /> Chia sẻ</button>
            </div>

            <h3 className="quiz-name-display">{quizTitle}</h3>

            <div className="lb-content-grid">
                {/* CỘT TRÁI: PODIUM */}
                <div className="podium-section">
                    <div className="podium-container">
                        {/* Hạng 2 */}
                        <div className="podium-item rank-2">
                            {top2 ? (
                                <>
                                    <div className="podium-avatar">
                                        {top2.full_name.charAt(0).toUpperCase()}
                                        <div className="rank-badge silver">2</div>
                                    </div>
                                    <div className="podium-name">{top2.full_name}</div>
                                    <div className="podium-score">{top2.score} điểm</div>
                                    <div className="podium-bar silver-bar"></div>
                                </>
                            ) : <div className="empty-podium"></div>}
                        </div>

                        {/* Hạng 1 */}
                        <div className="podium-item rank-1">
                            {top1 ? (
                                <>
                                    <div className="crown-icon"><FaCrown /></div>
                                    <div className="podium-avatar gold-border">
                                        {top1.full_name.charAt(0).toUpperCase()}
                                        <div className="rank-badge gold">1</div>
                                    </div>
                                    <div className="podium-name">{top1.full_name}</div>
                                    <div className="podium-score">{top1.score} điểm</div>
                                    <div className="podium-bar gold-bar"></div>
                                </>
                            ) : <div className="empty-podium">Chưa có dữ liệu</div>}
                        </div>

                        {/* Hạng 3 */}
                        <div className="podium-item rank-3">
                            {top3 ? (
                                <>
                                    <div className="podium-avatar">
                                        {top3.full_name.charAt(0).toUpperCase()}
                                        <div className="rank-badge bronze">3</div>
                                    </div>
                                    <div className="podium-name">{top3.full_name}</div>
                                    <div className="podium-score">{top3.score} điểm</div>
                                    <div className="podium-bar bronze-bar"></div>
                                </>
                            ) : <div className="empty-podium"></div>}
                        </div>
                    </div>
                </div>

                {/* CỘT PHẢI: DANH SÁCH CHI TIẾT */}
                <div className="list-section">
                    {leaderboard.map((student, index) => (
                        <div key={index} className={`list-item-card ${index === 0 ? 'top-1-card' : ''}`}>
                            <div className="rank-number">{index + 1}</div>
                            <div className="list-avatar">{student.full_name.charAt(0).toUpperCase()}</div>
                            <div className="list-info">
                                <div className="list-name">{student.full_name}</div>
                                {index === 0 && <FaCrown className="crown-mini" />}
                            </div>
                            <div className="list-stats">
                                <div className="score-text"><strong>{student.score}</strong> điểm</div>
                                <div className="time-text">{formatDuration(student.time_taken)}</div>
                            </div>
                            {index === 0 && <div className="medal-icon">🥇</div>}
                            {index === 1 && <div className="medal-icon">🥈</div>}
                            {index === 2 && <div className="medal-icon">🥉</div>}
                        </div>
                    ))}
                </div>
            </div>
        </>
    );

    // TRƯỜNG HỢP 1: NHÚNG
    if (isEmbedded) return <div className="leaderboard-main-scroll" style={{ padding: '20px 0', background: 'transparent' }}>{renderContent()}</div>;

    // TRƯỜNG HỢP 2: FULL PAGE
    return (
        <div className="eduquiz-dashboard">
            <header className="main-header"><div className="header-branding"><img src={logo} alt="Logo" className="header-logo" /><span className="user-name-display">{user.fullName}</span></div></header>
            <div className="main-content-area">
                <nav className="main-sidebar">{sidebarItems.map((item, index) => (<div key={index} className="sidebar-item-group"><div className={`sidebar-item ${item.subItems ? 'parent' : ''}`}>{item.icon} {item.name}</div></div>))}</nav>
                <main className="leaderboard-main-scroll">{renderContent()}</main>
            </div>
        </div>
    );
};

export default QuizLeaderboard;