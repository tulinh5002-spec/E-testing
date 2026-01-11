import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api, { getMyQuizzes } from '../api'; // Import API lấy danh sách
import '../pages/styles/QuizList.teacher.css';
import logo from '../assets/image/E.png';
import defaultAvatar from '../assets/image/avata.avif'; // Ảnh mặc định
import CreateQuizModal from './CreateQuizModal'; // Import Modal
import { FaSearch, FaPlus, FaFolder, FaRegFileAlt, FaCheck } from 'react-icons/fa';
import { MdOutlineCreateNewFolder } from "react-icons/md";
import { BiSolidBank } from "react-icons/bi";
import { FaChalkboardTeacher } from 'react-icons/fa';


// Cấu trúc Sidebar Menu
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

const QuizList = () => {
    const location = useLocation();
    // State lưu thông tin user
    const [user, setUser] = useState({ fullName: 'Người dùng', avatar: defaultAvatar });

    // State cho danh sách đề thi
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    // State cho Modal Tạo đề thi
    const [isModalOpen, setIsModalOpen] = useState(false);

    const navigate = useNavigate();

    useEffect(() => {

        fetchUserInfo();
        fetchQuizzes();
    }, [location.pathname]);

    // 1. Hàm lấy thông tin User từ API
    const fetchUserInfo = async () => {
        try {
            const res = await api.get('/auth/check', { withCredentials: true });

            if (res.data && res.data.isAuthenticated) {
                const u = res.data.user;

                setUser({
                    fullName: u.full_name || "Người dùng",
                    avatar: u.avatar || defaultAvatar
                });
            } else {
                console.warn("User chưa đăng nhập");
            }

        } catch (error) {
            console.error("Lỗi lấy thông tin user:", error);
        }
    };


   // 2. Hàm lấy danh sách đề thi từ API
    const fetchQuizzes = async () => {
        setLoading(true);
        try {
            // Gọi API thật để lấy danh sách
            const res = await api.get('/quizzes/my-list');

            // 👇👇👇 SỬA DÒNG NÀY 👇👇👇
            // Cũ (Sai): if (res && res.success) { 
            // Mới (Đúng): Phải vào res.data để lấy success
            if (res && res.data && res.data.success) { 
                setQuizzes(res.data.data); // Dữ liệu thật nằm ở res.data.data
            } else {
                setQuizzes([]); // Nếu không có dữ liệu hoặc lỗi
            }
        } catch (error) {
            console.error("Lỗi tải danh sách đề thi:", error);
            setQuizzes([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
    };

    // Hàm mở Modal thay vì chuyển trang
    const handleCreateQuiz = () => {
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
    };

    // Lọc danh sách theo từ khóa tìm kiếm
    const filteredQuizzes = quizzes.filter(quiz =>
        quiz.title.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="eduquiz-dashboard">
            {/* 1. HEADER */}
            <header className="main-header">
                <div className="header-branding">
                    <img src={logo} alt="EduQuiz Logo" className="header-logo" />
                    {/* Hiển thị tên User */}
                    <span className="user-name-display">{user.fullName}</span>
                </div>
                <div className="header-search-box">
                    <input type="text" placeholder="Tìm kiếm đề thi" />
                    <button className="search-icon-btn">🔍</button>
                </div>
                <div className="header-actions">
                    <button className="btn-error">Báo lỗi</button>

                    {/* Nút này sẽ mở Modal */}
                    <button className="btn-create" onClick={handleCreateQuiz}>+ Tạo đề thi</button>

                    <img
                        src={user.avatar}
                        alt="User Avatar"
                        className="header-avatar"
                        onError={(e) => { e.target.onerror = null; e.target.src = defaultAvatar; }}
                    />
                </div>
            </header>

            <div className="main-content-area">
                {/* 2. SIDEBAR */}
                <nav className="main-sidebar">
                    {sidebarItems.map((item, index) => (
                        <div key={index} className="sidebar-item-group">
                            <div className={`sidebar-item ${item.subItems ? 'parent' : ''}`}>
                                {item.icon} {item.name}
                            </div>
                            {item.subItems && (
                                <div className="submenu">
                                    {item.subItems.map((sub, subIndex) => (
                                        <div
                                            key={subIndex}
                                            className={`sidebar-subitem ${sub.active ? 'active' : ''}`}
                                            // THÊM SỰ KIỆN CLICK CHUYỂN TRANG
                                            onClick={() => {
                                                if (sub.path) navigate(sub.path);
                                            }}
                                        >
                                            {sub.icon} {sub.name}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </nav>

                {/* 3. MAIN CONTENT */}
                <main className="quiz-management-area">
                    <h2 className="section-title">Danh sách đề thi</h2>

                    <div className="quiz-list-controls">
                        <div className="quiz-tab active">{filteredQuizzes.length} Đề thi</div>
                        <div className="search-filter-box">
                            <input
                                type="text"
                                placeholder="Nhập từ khóa tìm kiếm..."
                                value={searchTerm}
                                onChange={handleSearch}
                            />
                            <button className="filter-btn">
                                <span><i className="fa fa-filter"></i></span>
                            </button>
                        </div>
                    </div>

                    {loading ? (
                        <p className="loading-state">Đang tải danh sách đề thi...</p>
                    ) : filteredQuizzes.length === 0 ? (
                        <div className="empty-state">
                            <p>Không tìm thấy đề thi nào!</p>
                        </div>
                    ) : (
                        <div className="quiz-grid-container">
                            {/* Render danh sách đề thi thật thành Card */}
                            {filteredQuizzes.map((quiz) => (
                                <div key={quiz.id}
                                    className="quiz-card"
                                    onClick={() => navigate(`/quiz/detail/${quiz.id}`)}>
                                    {/* 1. Icon giống hệt hình mẫu */}
                                    <div className="card-icon-box">
                                        <FaRegFileAlt className="icon-file-orange" />
                                        <div className="icon-check-circle">
                                            <FaCheck size={10} />
                                        </div>
                                    </div>

                                    {/* 2. Thông tin Tên, Ngày, Giờ */}
                                    <div className="card-info">
                                        <h4 className="quiz-name" title={quiz.title}>{quiz.title}</h4>

                                        <p className="meta-text">
                                            Ngày tạo: {
                                                // Kiểm tra xem có dữ liệu không. Nếu không có thì lấy ngày hiện tại để không bị lỗi Invalid
                                                new Date(quiz.createdAt || quiz.created_at || Date.now())
                                                    .toLocaleDateString('en-GB', { timeZone: 'UTC' })
                                            }
                                        </p>
                                        <p className="meta-text">
                                            Thời gian làm bài: {quiz.duration_minutes || 45} phút
                                        </p>
                                    </div>

                                    {/* 3. Badge số 0 màu xanh */}
                                    <div className="badge-circle-green tooltip">
                                        {Number(quiz.attempts_used || 0)}
                                        <span className="tooltip-text">Lượt làm</span>
                                    </div>

                                </div>
                            ))}
                        </div>
                    )}
                </main>
            </div>

            {/* 4. MODAL TẠO ĐỀ THI (Đặt ở cuối cùng) */}
            <CreateQuizModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
            />
        </div>
    );
};

export default QuizList;