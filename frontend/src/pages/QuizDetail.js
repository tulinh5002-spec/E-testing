import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api';
import './styles/QuizList.teacher.css';
import './styles/QuizDetail.css';
import logo from '../assets/image/E.png';
import defaultAvatar from '../assets/image/avata.avif';

// Import Icons
import {
    FaRegCopy, FaQrcode, FaShareAlt, FaCog, FaChartLine,
    FaHistory, FaTrophy, FaSyncAlt, FaTrashAlt, FaPen, FaSearch, FaFilter, FaBars, FaTh, FaCalendarAlt, FaClock, FaUserGraduate
} from 'react-icons/fa';
import { MdOutlineDocumentScanner } from "react-icons/md";
import { BiLeftArrowAlt } from "react-icons/bi";
import { FaChalkboardTeacher } from 'react-icons/fa';

const sidebarItems = [
    { name: 'Cá nhân', icon: '👤' },
    { name: 'Khám phá đề thi', icon: '🔍' },
    {
        name: 'Quản lý', icon: '⚙️', subItems: [
            { name: 'Bài tập', icon: '📝', path: '/teacher/exercises', active: false },
            { name: 'Đề thi', icon: '📄', active: true },
            { name: 'Lớp học', icon: <FaChalkboardTeacher />, path: '/teacher/class-list', active: false },
            { name: 'Cài đặt', icon: '🔧' },
        ]
    },
];

const QuizDetail = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const [user, setUser] = useState({ fullName: 'Người dùng', avatar: defaultAvatar });
    const [quizInfo, setQuizInfo] = useState(null);
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isMenuOpen, setIsMenuOpen] = useState(true); // State để kiểm soát menu
    

    useEffect(() => {
        fetchUserInfo();
        fetchQuizDetail();
        fetchSubmissions();
    }, [id]);

    const fetchUserInfo = async () => {
        try {
            const res = await api.get('/auth/check', { withCredentials: true });
            if (res.data?.isAuthenticated) {
                setUser({
                    fullName: res.data.user.full_name || "Người dùng",
                    avatar: res.data.user.avatar || defaultAvatar
                });
            }
        } catch (error) { console.error(error); }
    };

    const fetchQuizDetail = async () => {
        try {
            const res = await api.get(`/quizzes/${id}`);
            if (res.data?.success) setQuizInfo(res.data.data);
        } catch (err) { console.error(err); }
    };

    const fetchSubmissions = async () => {
        try {
            const res = await api.get(`/quizzes/${id}/submissions`);
            if (res.data?.success) {
                const rawList = res.data.data;
                const uniqueMap = {};

                rawList.forEach((sub) => {
                    const key = sub.email;
                    if (!uniqueMap[key]) {
                        uniqueMap[key] = sub;
                    } else {
                        if (Number(sub.score) > Number(uniqueMap[key].score)) {
                            uniqueMap[key] = sub;
                        }
                    }
                });

                const uniqueSubmissions = Object.values(uniqueMap);
                uniqueSubmissions.sort((a, b) => b.score - a.score);
                setSubmissions(uniqueSubmissions);
            }
        } catch (err) {
            console.error("Lỗi lấy danh sách bài làm:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteQuiz = async () => {
        if (!window.confirm("Bạn có chắc chắn muốn xóa đề thi này không?")) return;
        try {
            const res = await api.delete(`/quizzes/${id}`);
            if (res.data?.success) {
                alert("Xóa thành công!");
                navigate('/teacher/quiz-list');
            }
        } catch (err) { alert("Lỗi server!"); }
    };

    const formatDuration = (seconds) => {
        if (!seconds) return "0s";
        if (seconds < 60) return `${seconds} giây`;
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m} phút ${s} giây`;
    };

    const formatSubmitDate = (dateString) => {
        if (!dateString) return "";
        return new Date(dateString).toLocaleString('vi-VN', {
            hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric'
        });
    };

    if (loading) return <div style={{ padding: 40 }}>Đang tải dữ liệu...</div>;
    if (!quizInfo) return <div style={{ padding: 40, color: "red" }}>Không tìm thấy đề thi!</div>;

    return (
        <div className="eduquiz-dashboard">
            <header className="main-header">
                <div className="header-branding">
                    <img src={logo} alt="Logo" className="header-logo" />
                    <span className="user-name-display">{user.fullName}</span>
                </div>
                <div className="header-search-box">
                    <input type="text" placeholder="Tìm kiếm đề thi" />
                    <button className="search-icon-btn">🔍</button>
                </div>
                <div className="header-actions">
                    <button className="btn-error">Báo lỗi</button>
                    <button className="btn-create">+ Tạo đề thi</button>
                    <img src={user.avatar} alt="Avatar" className="header-avatar" onError={(e) => e.target.src = defaultAvatar} />
                </div>
            </header>

            <div className="main-content-area">
                <nav className="main-sidebar">
                    {sidebarItems.map((item, index) => (
                        <div key={index} className="sidebar-item-group">
                            <div className={`sidebar-item ${item.subItems ? 'parent' : ''}`}>
                                {item.icon} {item.name}
                            </div>
                            {item.subItems && (
                                <div className="submenu">
                                    {item.subItems.map((sub, subIndex) => (
                                        <div key={subIndex} className={`sidebar-subitem ${sub.active ? 'active' : ''}`}>
                                            {sub.icon} {sub.name}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </nav>

                <main className="quiz-detail-main">
                    <button className="btn-back-link" onClick={() => navigate('/teacher/quiz-list')}>
                        <BiLeftArrowAlt /> Quay lại
                    </button>

                    <div className="detail-layout" style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                        {/* CỘT TRÁI - Menu sẽ ẩn hiện dựa trên isMenuOpen */}
                        {isMenuOpen && (
                            <div className="detail-sidebar-left" style={{ width: '300px', flexShrink: 0 }}>
                                <div className="quiz-info-card">
                                    <div className="quiz-header-row">
                                        <div className="icon-file-orange">📄</div>
                                        <h3 className="quiz-title-large">{quizInfo.title}</h3>
                                        <button className="btn-icon-only"><FaQrcode /></button>
                                    </div>
                                    <div className="quiz-meta-list">
                                        <p>📅 Ngày tạo: {new Date(quizInfo.created_at).toLocaleDateString('vi-VN')}</p>
                                        <p>👤 Người tạo: {quizInfo.creator}</p>
                                        <p>📝 Số lượt làm: {quizInfo.attempts}</p>
                                    </div>
                                    <div className="quiz-action-row">
                                        <button className="btn-outline-primary"><FaRegCopy /> Copy link</button>
                                        <button className="btn-outline-gray"><FaShareAlt /> Chia sẻ</button>
                                    </div>
                                </div>

                                <div className="quiz-menu-list">
                                    <div className="menu-group-title">Menu</div>
                                    <div className="menu-item" onClick={() => navigate(`/quiz/settings/${id}`)}>
                                        <FaCog className="menu-icon" /> Cài đặt
                                    </div>
                                    <div className="menu-item" onClick={() => navigate(`/quiz/statistics/${id}`)}>
                                        <FaChartLine className="menu-icon" /> Thống kê
                                    </div>
                                    <div className="menu-item"><FaHistory className="menu-icon" /> Nhật ký hoạt động</div>
                                    <div className="menu-item" onClick={() => navigate(`/quiz/leaderboard/${id}`)}>
                                        <FaTrophy className="menu-icon" /> Bảng xếp hạng
                                    </div>
                                    <div className="menu-item text-red" onClick={handleDeleteQuiz}>
                                        <FaTrashAlt className="menu-icon" /> Xóa
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* CỘT PHẢI */}
                        <div className="detail-content-right" style={{ flex: 1 }}>
                            <div className="right-toolbar">
                                {/* Nút toggle menu */}
                                <button className="btn-icon-square" onClick={() => setIsMenuOpen(!isMenuOpen)}>
                                    <FaBars />
                                </button>
                                <div className="search-input-wrapper">
                                    <input type="text" placeholder="Tìm kiếm" />
                                    <FaSearch className="search-icon-small" />
                                </div>
                                
                            </div>

                            <h4 className="list-title">Danh sách đã thi ({submissions.length})</h4>

                            {submissions.length > 0 ? (
                                <div className="submission-grid">
                                    {submissions.map((sub) => (
                                        <div
                                            key={sub.id}
                                            className="submission-card cursor-pointer"
                                            onClick={() => navigate(`/submission/${sub.id}`)}
                                        >
                                            <div className="sub-card-header">
                                                <div className="sub-avatar-circle">
                                                    {sub.full_name ? sub.full_name.charAt(0).toUpperCase() : "U"}
                                                </div>
                                                <div className="sub-user-info">
                                                    <h4 className="sub-name">{sub.full_name}</h4>
                                                    <span className="sub-score">Điểm: <strong>{sub.score}</strong></span>
                                                </div>
                                            </div>
                                            <div className="sub-card-body">
                                                <div className="sub-row">
                                                    <span>Thời gian làm bài:</span>
                                                    <span>{formatDuration(sub.time_taken)}</span>
                                                </div>
                                                <div className="sub-row">
                                                    <span>Thời gian nộp bài:</span>
                                                    <span>{formatSubmitDate(sub.submitted_at)}</span>
                                                </div>
                                            </div>
                                            <div className="sub-row-link">
                                                <span>Nhận xét:</span>
                                                <button className="btn-edit-note"><FaPen size={12} /></button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="empty-submission-state">
                                    <h3>Chưa có dữ liệu nộp bài</h3>
                                    <p>Ấn nút "Copy link đề thi" để gửi cho học sinh thi.</p>
                                    <div className="empty-actions">
                                        <button className="btn-large-gray">
                                            <FaRegCopy /> Copy link đề thi
                                        </button>
                                    </div>
                                    <div className="app-download-section">
                                        <p>Hoặc</p>
                                        <p className="small-text">Tải App Azota Teacher tại đây để chấm bài bằng camera của điện thoại</p>
                                        <div className="app-badges">
                                            <img src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" alt="Google Play" />
                                            <img src="https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg" alt="App Store" />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
};

export default QuizDetail;