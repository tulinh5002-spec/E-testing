import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { updateQuiz, getMyClasses } from '../api';
import '../pages/styles/QuizList.teacher.css';
import '../pages/styles/QuizSettings.css';

import logo from '../assets/image/E.png';
import defaultAvatar from '../assets/image/avata.avif';
import { FaBell, FaHistory, FaChalkboardTeacher } from 'react-icons/fa';
import { BiLeftArrowAlt } from "react-icons/bi";
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Sidebar chỉ dùng khi chạy độc lập
const sidebarItems = [
    { name: 'Cá nhân', icon: '👤' },
    { name: 'Khám phá đề thi', icon: '🔍' },
    {
        name: 'Quản lý', icon: '⚙️', subItems: [
            { name: 'Bài tập', icon: '📝', path: '/teacher/exercises', active: false },
            { name: 'Đề thi', icon: '📄', active: true }, // Mặc định active Đề thi
            { name: 'Lớp học', icon: <FaChalkboardTeacher />, path: '/teacher/class-list', active: false },
            { name: 'Chuyên mục', icon: '📚' },
            { name: 'Cài đặt', icon: '🔧' },
        ]
    },
];

// NHẬN PROP quizId (khi nhúng) và isEmbedded
const QuizSettings = ({ quizIdProp, isEmbedded = false }) => {
    const navigate = useNavigate();
    const params = useParams();
    
    // Nếu có quizIdProp (từ class) thì dùng, không thì lấy từ URL
    const id = quizIdProp || params.id; 

    const [user, setUser] = useState({ fullName: 'Người dùng', avatar: defaultAvatar });
    
    // ... STATE GIỮ NGUYÊN ...
    const [studentEmails, setStudentEmails] = useState([]);
    const [emailInput, setEmailInput] = useState("");
    const [configType, setConfigType] = useState('test');
    const [quizName, setQuizName] = useState('');
    const [duration, setDuration] = useState(10);
    const [attempts, setAttempts] = useState(1);
    const [password, setPassword] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [attempts_allowed, setAttemptsAllowed] = useState(1);
    const [assignTo, setAssignTo] = useState('all');
    const [classList, setClassList] = useState([]);
    const [selectedClassId, setSelectedClassId] = useState('');
    const [isProctored, setIsProctored] = useState(false);
    const [shuffleQuestions, setShuffleQuestions] = useState(false);
    const [shuffleAnswers, setShuffleAnswers] = useState(false);

    const toDatetimeLocal = (value) => {
        if (!value) return "";
        const d = new Date(value);
        return d.toISOString().slice(0, 16);
    };

    // ... LOGIC XỬ LÝ (GIỮ NGUYÊN) ...
    const handleEmailKeyDown = (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            const email = emailInput.trim();
            if (!email) return;
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) return alert("Email không hợp lệ!");
            if (studentEmails.includes(email)) return alert("Email đã tồn tại!");
            setStudentEmails([...studentEmails, email]);
            setEmailInput("");
        }
    };
    const removeEmail = (email) => setStudentEmails(studentEmails.filter(e => e !== email));

    useEffect(() => {
        const fetchUserInfo = async () => {
            try {
                const res = await api.get('/auth/check', { withCredentials: true });
                if (res.data?.isAuthenticated) {
                    setUser({ fullName: res.data.user.full_name, avatar: res.data.user.avatar });
                }
            } catch (error) { console.error(error); }
        };

        const fetchQuizDetail = async () => {
            if(!id) return;
            try {
                const res = await api.get(`/quizzes/${id}`);
                if (res.data?.success) {
                    const q = res.data.data;
                    setQuizName(q.title || "");
                    setDuration(q.duration ?? q.duration_minutes ?? 10);
                    setAttempts(q.attempts || 1);
                    setPassword(q.access_password || "");
                    setStartDate(toDatetimeLocal(q.start_time));
                    setEndDate(toDatetimeLocal(q.end_time));
                    setAttemptsAllowed(q.attempts_allowed || 1);
                    setIsProctored(q.is_proctored === 1 || q.is_proctored === true);
                    setShuffleQuestions(q.shuffle_questions === 1 || q.shuffle_questions === true);
                    setShuffleAnswers(q.shuffle_answers === 1 || q.shuffle_answers === true);
                    setAssignTo(q.assignType || "all");
                    setSelectedClassId(q.assignTarget || "");
                }
            } catch (err) { console.error(err); }
        };

        const fetchClasses = async () => {
            try {
                const res = await getMyClasses();
                if (res?.success) setClassList(res.data);
            } catch (err) { console.error(err); }
        };

        fetchUserInfo();
        fetchQuizDetail();
        fetchClasses();
    }, [id]);

    const handlePublish = async () => {
        if (!quizName.trim()) return toast.error("Tên đề thi không được để trống!");
        const payload = {
            id, title: quizName, duration, attempts, password, startDate, endDate,
            status: "published", attempts_allowed, is_proctored: isProctored,
            shuffle_questions: shuffleQuestions, shuffle_answers: shuffleAnswers,
            assignType: assignTo, assignTarget: assignTo === "class" ? selectedClassId : null,
            studentEmails: assignTo === "student" ? studentEmails : []
        };

        try {
            const res = await updateQuiz(payload);
            if (res?.success) {
                toast.success("Cập nhật thành công!");
                if (!isEmbedded) setTimeout(() => navigate(`/quiz/detail/${id}`), 1200);
            } else toast.error(res?.message || "Thất bại!");
        } catch (err) { toast.error("Lỗi server!"); }
    };

    // --- PHẦN RENDER NỘI DUNG FORM (DÙNG CHUNG) ---
    const renderFormContent = () => (
        <div className="settings-container" style={isEmbedded ? {padding: 0, margin: 0, maxWidth: '100%'} : {}}>
             {!isEmbedded && (
                 <button className="btn-back-header" onClick={() => navigate(`/quiz/detail/${id}`)}>
                    <BiLeftArrowAlt size={20} /> Quay lại
                </button>
             )}
            
            <h2 className="settings-title" style={isEmbedded ? {fontSize: '18px'} : {}}>
                {isEmbedded ? 'Cài đặt: ' : 'Tên đề thi: '} <strong>{quizName}</strong>
            </h2>

            <div className="setting-card">
                <div className="card-row-header">
                    <label className="label-main">Loại cấu hình</label>
                    <div className="toggle-group">
                        <button className={`toggle-btn ${configType === "test" ? "active" : ""}`} onClick={() => setConfigType("test")}>Kiểm tra</button>
                        <button className={`toggle-btn ${configType === "practice" ? "active" : ""}`} onClick={() => setConfigType("practice")}>Luyện tập</button>
                    </div>
                </div>
            </div>

            <div className="setting-card">
                <h3 className="card-title">Cấu hình chung</h3>
                <div className="form-group"><label>Tên đề thi</label><input className="input-field" value={quizName} onChange={(e) => setQuizName(e.target.value)} /></div>
                <div className="form-group"><label>Thời gian làm bài (phút)</label><input type="number" className="input-field" min="1" value={duration} onChange={(e) => setDuration(Number(e.target.value))} /></div>
                <div className="form-group">
                    <label>Thời gian giao đề</label>
                    <div className="date-range-picker">
                        <div className="date-input-box"><input type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
                        <span className="divider">Đến</span>
                        <div className="date-input-box"><input type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} /></div>
                        <button className="btn-reset" onClick={() => { setStartDate(""); setEndDate(""); }}><FaHistory /> Đặt lại</button>
                    </div>
                </div>
                <div className="form-group">
                    <label>Ai được phép làm</label>
                    <div className="radio-group">
                        <label className="radio-item"><input type="radio" checked={assignTo === "all"} onChange={() => setAssignTo("all")} /> Tất cả mọi người</label>
                        <label className="radio-item"><input type="radio" checked={assignTo === "class"} onChange={() => setAssignTo("class")} /> Giao theo lớp</label>
                        <label className="radio-item"><input type="radio" checked={assignTo === "student"} onChange={() => setAssignTo("student")} /> Giao theo học sinh</label>
                    </div>
                </div>
                {assignTo === "class" && (
                    <div className="form-group sub-section"><label>Chọn lớp áp dụng *</label>
                        <select className="input-select" value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)}>
                            <option value="">-- Chọn lớp học --</option>
                            {classList.map(c => <option key={c.id} value={c.id}>{c.name} ({c.school_year})</option>)}
                        </select>
                    </div>
                )}
                 {assignTo === "student" && (
                    <div className="form-group sub-section">
                        <label>Nhập email học sinh</label>
                        <div className="email-multi-input">
                            {studentEmails.map((email, idx) => (<span key={idx} className="email-tag">{email}<button className="remove-tag" onClick={() => removeEmail(email)}>×</button></span>))}
                            <input type="text" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} onKeyDown={handleEmailKeyDown} placeholder="Nhập email và nhấn Enter" className="email-input-box"/>
                        </div>
                    </div>
                )}
            </div>

            <div className="setting-card">
                <h3 className="card-title">Bảo mật & Cấu hình thi</h3>
                <div className="form-group"><label>Số lượt làm</label><input type="number" className="input-field" min="1" value={attempts_allowed} onChange={(e) => setAttemptsAllowed(Number(e.target.value))} /></div>
                <div className="form-group"><label>Mật khẩu đề thi</label><input className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Nhập mật khẩu..." /></div>
                <div className="form-group" style={{ marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '15px' }}>
                    <label style={{ marginBottom: '10px', display: 'block', fontWeight: 600 }}>Giám sát tự động</label>
                    <div className="radio-group" style={{ display: 'flex', gap: '20px' }}>
                        <label className="radio-item" style={{ cursor: 'pointer' }}><input type="radio" checked={!isProctored} onChange={() => setIsProctored(false)} style={{ marginRight: '5px' }} /> Tắt</label>
                        <label className="radio-item" style={{ cursor: 'pointer' }}><input type="radio" checked={isProctored} onChange={() => setIsProctored(true)} style={{ marginRight: '5px' }} /> Giám sát thoát màn hình</label>
                    </div>
                </div>
                <div className="form-group" style={{ marginTop: '15px' }}>
                    <label style={{ marginBottom: '10px', display: 'block', fontWeight: 600 }}>Đảo đề thi</label>
                    <div className="checkbox-group" style={{ display: 'flex', gap: '20px' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}><input type="checkbox" checked={shuffleQuestions} onChange={(e) => setShuffleQuestions(e.target.checked)} style={{ width: '18px', height: '18px' }} /> Đảo câu hỏi</label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}><input type="checkbox" checked={shuffleAnswers} onChange={(e) => setShuffleAnswers(e.target.checked)} style={{ width: '18px', height: '18px' }} /> Đảo đáp án</label>
                    </div>
                </div>
            </div>

            <div className="setting-card" style={{ textAlign: "right", paddingTop: 30 }}>
                <button className="btn-publish" onClick={handlePublish}>Lưu cài đặt</button>
            </div>
        </div>
    );

    // NẾU ĐƯỢC NHÚNG -> CHỈ TRẢ VỀ FORM
    if (isEmbedded) {
        return renderFormContent();
    }

    // NẾU CHẠY ĐỘC LẬP -> TRẢ VỀ FULL PAGE (Kèm Sidebar Đề thi)
    return (
        <div className="eduquiz-dashboard">
            <ToastContainer position="top-right" autoClose={2000} />
            <header className="main-header">
                <div className="header-branding"><img src={logo} alt="Logo" className="header-logo" /><span className="user-name-display">{user.fullName}</span></div>
            </header>
            <div className="main-content-area">
                <nav className="main-sidebar">
                    {sidebarItems.map((item, idx) => (
                        <div key={idx} className="sidebar-item-group">
                            <div className={`sidebar-item ${item.subItems ? 'parent' : ''}`}>{item.icon} {item.name}</div>
                            {item.subItems && (
                                <div className="submenu">
                                    {item.subItems.map((sub, subIdx) => (
                                        <div key={subIdx} className={`sidebar-subitem ${sub.active ? 'active' : ''}`}>{sub.icon} {sub.name}</div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </nav>
                <main className="settings-main-scroll">
                    {renderFormContent()}
                </main>
            </div>
        </div>
    );
};

export default QuizSettings;