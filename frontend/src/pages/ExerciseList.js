import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api, { updateQuiz, getMyClasses } from '../api'; 
import '../pages/styles/QuizList.teacher.css';
// Import thêm CSS chi tiết và cài đặt để dùng cho phần Embedded
import '../pages/styles/QuizDetail.css'; 
import '../pages/styles/QuizSettings.css';

import logo from '../assets/image/E.png';
import defaultAvatar from '../assets/image/avata.avif';
import CreateQuizModal from './CreateQuizModal'; 

// Import Icons
import { 
    FaRegFileAlt, FaCheck, FaChalkboardTeacher, FaSearch, FaPlus, 
    FaCog, FaChartLine, FaHistory, FaTrophy, FaTrashAlt, FaBars, FaFilter, FaRegCopy, FaShareAlt, FaQrcode
} from 'react-icons/fa';
import { BiLeftArrowAlt } from "react-icons/bi";
import { MdOutlineDocumentScanner } from "react-icons/md";

// --- IMPORT CÁC COMPONENT CON (Để nhúng vào) ---
import QuizSettings from './QuizSettings';
import QuizStatistics from './QuizStatistics';
import QuizLeaderboard from './QuizLeaderboard';

// Placeholder cho Nhật ký
const InternalHistory = () => (
    <div style={{padding: '40px', textAlign: 'center', background: 'white', borderRadius: '8px'}}>
        <FaHistory size={40} color="#ccc" style={{marginBottom: '10px'}}/>
        <h3>Nhật ký hoạt động</h3>
        <p style={{color: '#666'}}>Chức năng đang được cập nhật...</p>
    </div>
);

const sidebarItems = [
    { name: 'Cá nhân', icon: '👤' },
    { name: 'Khám phá đề thi', icon: '🔍' },
    {
        name: 'Quản lý', icon: '⚙️', subItems: [
            { name: 'Bài tập', icon: '📝', path: '/teacher/exercises', active: true },
            { name: 'Đề thi', icon: '📄', path: '/teacher/quiz-list', active: false },
            { name: 'Lớp học', icon: <FaChalkboardTeacher />, path: '/teacher/class-list', active: false },
            { name: 'Cài đặt', icon: '🔧' },
        ]
    },
];

const ExerciseList = () => {
    const location = useLocation();
    const navigate = useNavigate();
    
    const [user, setUser] = useState({ fullName: 'Người dùng', avatar: defaultAvatar });
    const [exercises, setExercises] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);

    // --- STATE CHO CHI TIẾT BÀI TẬP (EMBEDDED) ---
    const [selectedQuiz, setSelectedQuiz] = useState(null); 
    const [quizSubmissions, setQuizSubmissions] = useState([]); 
    const [quizLoading, setQuizLoading] = useState(false);

    useEffect(() => {
        fetchUserInfo();
        fetchExercises();
    }, [location.pathname]);

    const fetchUserInfo = async () => {
        try {
            const res = await api.get('/auth/check', { withCredentials: true });
            if (res.data?.isAuthenticated) {
                const u = res.data.user;
                setUser({ fullName: u.full_name || "Người dùng", avatar: u.avatar || defaultAvatar });
            }
        } catch (error) { console.error("Lỗi lấy user:", error); }
    };

    const fetchExercises = async () => {
        setLoading(true);
        try {
            const res = await api.get('/quizzes/my-list?type=practice');
            if (res?.data?.success) setExercises(res.data.data);
            else setExercises([]);
        } catch (error) {
            console.error("Lỗi tải danh sách:", error);
            setExercises([]);
        } finally {
            setLoading(false);
        }
    };

    // --- HÀM XỬ LÝ KHI BẤM VÀO CARD BÀI TẬP ---
    const handleOpenQuizDetail = async (quiz) => {
        setSelectedQuiz(quiz); // Set bài tập đang chọn -> Chuyển sang View Chi tiết
        setQuizSubmissions([]);
        setQuizLoading(true);
        try {
            const res = await api.get(`/quizzes/${quiz.id}/submissions`);
            if (res.data?.success) {
                // Lọc lấy điểm cao nhất của mỗi người (nếu cần)
                const allSubmissions = res.data.data;
                const uniqueMap = {};
                allSubmissions.forEach((sub) => {
                    const key = sub.email;
                    if (!uniqueMap[key] || Number(sub.score) > Number(uniqueMap[key].score)) {
                        uniqueMap[key] = sub;
                    }
                });
                const final = Object.values(uniqueMap).sort((a, b) => b.score - a.score);
                setQuizSubmissions(final);
            }
        } catch (error) {
            console.error("Lỗi tải bài làm:", error);
        } finally {
            setQuizLoading(false);
        }
    };

    const handleDeleteQuiz = async (quizId) => {
        if (!window.confirm("Bạn có chắc chắn muốn xóa bài tập này?")) return;
        try {
            const res = await api.delete(`/quizzes/${quizId}`);
            if (res.data?.success) {
                alert("Xóa thành công!");
                setSelectedQuiz(null); // Quay lại danh sách
                fetchExercises(); // Load lại danh sách
            }
        } catch (err) { alert("Lỗi server!"); }
    };

    const handleSearch = (e) => setSearchTerm(e.target.value);
    
    // Helper formats
    const formatDateTime = (d) => d ? new Date(d).toLocaleDateString('en-GB') : '...';
    const formatDuration = (s) => `${Math.floor(s / 60)}p ${s % 60}s`;

    // Lọc danh sách
    const filteredExercises = exercises.filter(ex => ex.title.toLowerCase().includes(searchTerm.toLowerCase()));


    // 🔥🔥 COMPONENT CHI TIẾT BÀI TẬP (EMBEDDED) 🔥🔥
    // (Giống hệt ClassDetail nhưng được tùy chỉnh cho ExerciseList)
    const QuizDetailEmbedded = ({ quiz, submissions, loading, onBack }) => {
        const [currentView, setCurrentView] = useState('overview'); 
        const [isEmbeddedMenuOpen, setIsEmbeddedMenuOpen] = useState(true);

        const handleBack = () => {
            if (currentView !== 'overview') setCurrentView('overview');
            else onBack();
        };

        const renderRightContent = () => {
            switch(currentView) {
                case 'settings': return <QuizSettings quizIdProp={quiz.id} isEmbedded={true} />;
                case 'stats': return <QuizStatistics quizIdProp={quiz.id} isEmbedded={true} />;
                case 'leaderboard': return <QuizLeaderboard quizIdProp={quiz.id} isEmbedded={true} />;
                case 'history': return <InternalHistory />;
                case 'overview':
                default:
                    return (
                        <>
                            <div className="right-toolbar" style={{ position: 'sticky', top: 0, zIndex: 10, background: '#f4f6f8', paddingBottom: '10px' }}>
                                <button className="btn-icon-square" onClick={() => setIsEmbeddedMenuOpen(!isEmbeddedMenuOpen)}><FaBars /></button>
                                <div className="search-input-wrapper"><input type="text" placeholder="Tìm kiếm" /><FaSearch className="search-icon-small" /></div>
                                <button className="btn-filter"><FaFilter /> Bộ lọc</button>
                                <button className="btn-scan-orange"><MdOutlineDocumentScanner /> Chấm File Scan</button>
                            </div>

                            <h4 className="list-title" style={{margin: '10px 0'}}>Danh sách đã nộp ({submissions.length})</h4>

                            {loading ? <p>Đang tải...</p> : (
                                <div className="submission-grid" style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '15px'}}>
                                    {submissions.length > 0 ? submissions.map((sub) => (
                                        <div key={sub.id} className="submission-card cursor-pointer" onClick={() => navigate(`/submission/${sub.id}`)} style={{background: 'white', padding: '15px', borderRadius: '8px', border: '1px solid #eee', display: 'flex', flexDirection: 'column', gap: '10px'}}>
                                            <div className="sub-card-header" style={{display: 'flex', gap: '10px', marginBottom: '10px'}}>
                                                <div className="sub-avatar-circle" style={{width: '36px', height: '36px', borderRadius: '50%', background: '#e3f2fd', color: '#1976d2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold'}}>
                                                    {sub.full_name ? sub.full_name.charAt(0).toUpperCase() : "U"}
                                                </div>
                                                <div className="sub-user-info">
                                                    <h4 style={{margin: 0, fontSize: '14px'}}>{sub.full_name}</h4>
                                                    <span style={{fontSize: '13px', color: '#1976d2', fontWeight: 'bold'}}>Điểm: {Number(sub.score).toFixed(2)}</span>
                                                </div>
                                            </div>
                                            <div style={{fontSize: '12px', color: '#666'}}>
                                                <p style={{margin:'5px 0'}}>Thời gian: {formatDuration(sub.time_taken)}</p>
                                                <p style={{margin:'5px 0'}}>Nộp: {new Date(sub.submitted_at).toLocaleString('vi-VN')}</p>
                                            </div>
                                        </div>
                                    )) : (
                                        <div className="empty-submission-state" style={{gridColumn: '1 / -1', textAlign: 'center', padding: '40px', background: 'white', borderRadius: '8px', border: '1px dashed #ddd'}}>
                                            <h3>Chưa có dữ liệu nộp bài</h3>
                                            <p style={{color: '#888'}}>Ấn nút "Copy link" để gửi cho học sinh làm bài.</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    );
            }
        };

        return (
            <div className="quiz-detail-embedded" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
                <div style={{ marginBottom: '15px', flexShrink: 0 }}>
                    <button className="btn-back-text" onClick={handleBack}>
                        <BiLeftArrowAlt size={20} /> {currentView === 'overview' ? 'Quay lại danh sách bài tập' : 'Quay lại chi tiết'}
                    </button>
                </div>
                <div className="detail-layout" style={{ display: 'flex', gap: '20px', alignItems: 'flex-start', paddingBottom: '20px', position: 'relative' }}>
                    {isEmbeddedMenuOpen && (
                        <div className="detail-sidebar-left" style={{ width: '300px', flexShrink: 0, transition: 'all 0.3s ease' }}>
                            <div className="quiz-info-card">
                                <div className="quiz-header-row"><div className="icon-file-orange">📄</div><h3 className="quiz-title-large" style={{fontSize: '16px'}}>{quiz.title}</h3></div>
                                <div className="quiz-meta-list"><p>📅 Ngày tạo: {formatDateTime(quiz.created_at)}</p><p>👤 Người tạo: {user.fullName}</p><p>📝 Số lượt làm: {quiz.submitted_count}</p></div>
                                <div className="quiz-action-row"><button className="btn-outline-primary"><FaRegCopy /> Copy link</button><button className="btn-outline-gray"><FaShareAlt /> Chia sẻ</button></div>
                            </div>
                            <div className="quiz-menu-list" style={{marginTop: '15px'}}>
                                <div className="menu-group-title">Menu</div>
                                <div className={`menu-item ${currentView === 'settings' ? 'active-menu' : ''}`} onClick={() => setCurrentView('settings')}><FaCog className="menu-icon" /> Cài đặt</div>
                                <div className={`menu-item ${currentView === 'stats' ? 'active-menu' : ''}`} onClick={() => setCurrentView('stats')}><FaChartLine className="menu-icon" /> Thống kê</div>
                                <div className={`menu-item ${currentView === 'history' ? 'active-menu' : ''}`} onClick={() => setCurrentView('history')}><FaHistory className="menu-icon" /> Nhật ký hoạt động</div>
                                <div className={`menu-item ${currentView === 'leaderboard' ? 'active-menu' : ''}`} onClick={() => setCurrentView('leaderboard')}><FaTrophy className="menu-icon" /> Bảng xếp hạng</div>
                                <div className="menu-item text-red" onClick={() => handleDeleteQuiz(quiz.id)}><FaTrashAlt className="menu-icon" /> Xóa</div>
                            </div>
                        </div>
                    )}
                    <div className="detail-content-right" style={{ flex: 1 }}>{renderRightContent()}</div>
                </div>
            </div>
        );
    };

    return (
        <div className="eduquiz-dashboard">
            {/* HEADER */}
            <header className="main-header">
                <div className="header-branding">
                    <img src={logo} alt="Logo" className="header-logo" />
                    <span className="user-name-display">{user.fullName}</span>
                </div>
                <div className="header-search-box">
                    <input type="text" placeholder="Tìm kiếm bài tập" />
                    <button className="search-icon-btn">🔍</button>
                </div>
                <div className="header-actions">
                    <button className="btn-error">Báo lỗi</button>
                    {/* Chỉ hiện nút tạo khi ở danh sách chính */}
                    {!selectedQuiz && <button className="btn-create" onClick={() => setIsModalOpen(true)}>+ Tạo bài tập</button>}
                    <img src={user.avatar} alt="Avatar" className="header-avatar" onError={(e) => e.target.src = defaultAvatar} />
                </div>
            </header>

            <div className="main-content-area">
                {/* SIDEBAR */}
                <nav className="main-sidebar">
                    {sidebarItems.map((item, index) => (
                        <div key={index} className="sidebar-item-group">
                            <div className={`sidebar-item ${item.subItems ? 'parent' : ''}`}>{item.icon} {item.name}</div>
                            {item.subItems && <div className="submenu">{item.subItems.map((sub, i) => (
                                <div key={i} className={`sidebar-subitem ${sub.active ? 'active' : ''}`} onClick={() => sub.path && navigate(sub.path)} style={{cursor:'pointer'}}>
                                    {sub.icon} {sub.name}
                                </div>
                            ))}</div>}
                        </div>
                    ))}
                </nav>

                {/* MAIN CONTENT */}
                <main className="quiz-management-area">
                    {/* LOGIC ĐIỀU HƯỚNG */}
                    {selectedQuiz ? (
                        /* VIEW 1: CHI TIẾT BÀI TẬP (EMBEDDED) */
                        <QuizDetailEmbedded 
                            quiz={selectedQuiz} 
                            submissions={quizSubmissions} 
                            loading={quizLoading} 
                            onBack={() => setSelectedQuiz(null)} 
                        />
                    ) : (
                        /* VIEW 2: DANH SÁCH BÀI TẬP (LIST) */
                        <>
                            <h2 className="section-title">Danh sách bài tập</h2>
                            <div className="quiz-list-controls">
                                <div className="quiz-tab active">{filteredExercises.length} Bài tập</div>
                                <div className="search-filter-box">
                                    <input type="text" placeholder="Nhập tên bài tập..." value={searchTerm} onChange={handleSearch} />
                                    <button className="filter-btn"><span><FaFilter /></span></button>
                                </div>
                            </div>

                            {loading ? <p className="loading-state">Đang tải danh sách bài tập...</p> : 
                            filteredExercises.length === 0 ? <div className="empty-state"><p>Chưa có bài tập nào!</p></div> : (
                                <div className="quiz-grid-container">
                                    {filteredExercises.map((ex) => (
                                        <div key={ex.id} className="quiz-card" onClick={() => handleOpenQuizDetail(ex)}>
                                            <div className="card-icon-box">
                                                <FaRegFileAlt className="icon-file-orange" />
                                                <div className="icon-check-circle"><FaCheck size={10} /></div>
                                            </div>
                                            <div className="card-info">
                                                <h4 className="quiz-name" title={ex.title}>{ex.title}</h4>
                                                <p className="meta-text">Ngày tạo: {formatDateTime(ex.createdAt || ex.created_at)}</p>
                                                <p className="meta-text">Thời gian: {ex.duration_minutes || 45} phút</p>
                                            </div>
                                            <div className="badge-circle-green tooltip">
                                                {Number(ex.attempts_used || 0)}
                                                <span className="tooltip-text">Lượt làm</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </main>
            </div>

            <CreateQuizModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
        </div>
    );
};

export default ExerciseList;