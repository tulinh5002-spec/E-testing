import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import '../pages/styles/QuizList.teacher.css';
import './styles/SubmissionDetail.css';
import logo from '../assets/image/E.png';
import defaultAvatar from '../assets/image/avata.avif';

// Import Icons
import {
    FaArrowLeft, FaCheckCircle, FaTimesCircle, FaPen, FaTrashAlt, FaUser,
    FaChalkboardTeacher, FaSearch, FaChevronLeft, FaChevronRight, FaInfoCircle,
     FaExclamationTriangle 
} from 'react-icons/fa';
import { BiLeftArrowAlt } from "react-icons/bi";


// Sidebar Menu (Giữ nguyên)
const sidebarItems = [
    { name: 'Cá nhân', icon: '👤' },
    { name: 'Khám phá đề thi', icon: '🔍' },
    {
        name: 'Quản lý', icon: '⚙️', subItems: [
            { name: 'Đề thi', icon: '📄', active: true },
            { name: 'Lớp học', icon: <FaChalkboardTeacher />, active: false },
            { name: 'Chuyên mục', icon: '📚' },
            { name: 'Cài đặt', icon: '🔧' },
        ]
    },
];

const SubmissionDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [user, setUser] = useState({ fullName: 'Người dùng', avatar: defaultAvatar });
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    // 🔥 STATE MỚI: Quản lý đóng/mở sidebar thông tin
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);

    useEffect(() => {
        fetchUserInfo();
        fetchDetail();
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

    const fetchDetail = async () => {
        try {
            const res = await api.get(`/quizzes/submissions/${id}/detail`);
            if (res.data.success) {
                setData(res.data.data);
            }
        } catch (error) {
            console.error("Lỗi:", error);
        } finally {
            setLoading(false);
        }
    };

    const formatDuration = (sec) => {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${m > 0 ? m + ' phút ' : ''}${s} giây`;
    };

    if (loading) return <div style={{ padding: 40 }}>Đang tải dữ liệu...</div>;
    if (!data) return <div style={{ padding: 40, color: 'red' }}>Không tìm thấy dữ liệu!</div>;

    const { submission, questions } = data;

    return (
        <div className="eduquiz-dashboard">
            {/* HEADER */}
            <header className="main-header">
                <div className="header-branding">
                    <img src={logo} alt="Logo" className="header-logo" />
                    <span className="user-name-display">{user.fullName}</span>
                </div>
                <div className="header-search-box">
                    <input type="text" placeholder="Tìm kiếm..." />
                    <button className="search-icon-btn">🔍</button>
                </div>
                <div className="header-actions">
                    <button className="btn-error">Báo lỗi</button>
                    <img src={user.avatar} alt="Avatar" className="header-avatar" onError={(e) => e.target.src = defaultAvatar} />
                </div>
            </header>

            <div className="main-content-area">
                {/* MENU APP BÊN TRÁI (Cố định) */}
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

                {/* MAIN CONTENT */}
                <main className="submission-detail-main">

                    <div className="sub-top-bar">
                        <button onClick={() => navigate(-1)} className="btn-back-link">
                            <BiLeftArrowAlt /> Quay lại
                        </button>
                        <div className="sub-title-row">
                            <h2>{submission.quiz_title}</h2>
                            <span className="badge-done">Đã chấm</span>
                        </div>
                    </div>

                    <div className="sub-layout-columns">

                        {/* --- CỘT TRÁI: THÔNG TIN (Có thể ẩn/hiện) --- */}
                        <div className={`sub-sidebar-info ${!isSidebarOpen ? 'collapsed' : ''}`}>

                            {/* Nút đóng sidebar */}
                            <button className="btn-toggle-sidebar close" onClick={() => setIsSidebarOpen(false)} title="Đóng thông tin">
                                <FaChevronLeft />
                            </button>

                            <div className="sidebar-inner-content">
                                <div className="student-card">
                                    <div className="student-avatar">
                                        {submission.full_name?.charAt(0).toUpperCase() || <FaUser />}
                                    </div>
                                    <div className="student-info">
                                        <h3>{submission.full_name}</h3>
                                        <p>{submission.email}</p>
                                    </div>
                                </div>

                                <div className="score-card">
                                    <div className="score-title">Thông tin chi tiết</div>
                                    <div className="score-number">
                                        Điểm: <span>{submission.score}/10</span>
                                    </div>
                                    <div className="meta-row">
                                        <span>Thời gian làm bài:</span>
                                        <b>{formatDuration(submission.time_taken)}</b>
                                    </div>
                                    <div className="meta-row">
                                        <span>Thời gian nộp:</span>
                                        <b>{new Date(submission.submitted_at).toLocaleString('vi-VN')}</b>
                                    </div>
                                    <div className="meta-row">
                                        <span>Trắc nghiệm:</span>
                                        <b>{submission.correct_answers}/{submission.total_questions} câu</b>
                                    </div>
                                    {/* 🟢 THÊM ĐOẠN NÀY VÀO ĐÂY */}
                                    <div className="meta-row">
                                        <span>Số lần thoát màn hình:</span>
                                        <b style={{
                                            color: submission.tab_violation_count > 0 ? '#dc3545' : 'inherit', // Màu đỏ nếu > 0
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '5px'
                                        }}>
                                            {submission.tab_violation_count || 0}
                                            {submission.tab_violation_count > 0 && <FaExclamationTriangle title="Cảnh báo: Có vi phạm" />}
                                        </b>
                                    </div>
                                    <div className="teacher-comment">
                                        <label>Nhận xét:</label>
                                        <div className="comment-box">
                                            <span>Chưa có nhận xét</span>
                                            <FaPen className="edit-icon" />
                                        </div>
                                    </div>
                                    <button className="btn-delete-sub">
                                        <FaTrashAlt /> Xóa bài thi và cho thi lại
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* --- CỘT PHẢI: CHI TIẾT CÂU HỎI --- */}
                        <div className="sub-content-questions">

                            {/* Nút mở sidebar (Chỉ hiện khi sidebar đóng) */}
                            {!isSidebarOpen && (
                                <button className="btn-open-sidebar" onClick={() => setIsSidebarOpen(true)}>
                                    <FaInfoCircle /> Xem thông tin bài làm
                                </button>
                            )}

                            <div className="section-header">Trắc nghiệm</div>

                            {questions.map((q, index) => (
                                <div key={q.id} className="question-card">
                                    <div className="question-header">
                                        <span className="q-num">Câu {index + 1}</span>
                                        <span className="q-id">ID: {q.id}</span>
                                    </div>
                                    <div className="question-text">{q.content}</div>
                                    <div className="options-list">
                                        {q.options.map((opt, i) => {
                                            const label = String.fromCharCode(65 + i);
                                            let optionClass = "option-item";
                                            let icon = null;

                                            if (opt.is_correct) {
                                                optionClass += " correct";
                                                icon = <FaCheckCircle className="status-icon" />;
                                            } else if (opt.is_selected && !opt.is_correct) {
                                                optionClass += " wrong";
                                                icon = <FaTimesCircle className="status-icon" />;
                                            } else if (opt.is_selected && opt.is_correct) {
                                                optionClass += " selected-correct";
                                            }
                                            if (opt.is_selected) optionClass += " user-selected";

                                            return (
                                                <div key={opt.id} className={optionClass}>
                                                    <span className="opt-label">{label}.</span>
                                                    <span className="opt-content">{opt.content}</span>
                                                    {icon}
                                                </div>
                                            );
                                        })}
                                    </div>
                                    {q.options.find(o => o.is_correct && !o.is_selected) && (
                                        <div className="correct-hint">
                                            Đáp án đúng: <strong>{q.options.find(o => o.is_correct).content}</strong>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
};

export default SubmissionDetail;