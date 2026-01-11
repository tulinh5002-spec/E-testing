import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getMyClasses, createClass } from '../api'; 
import '../pages/styles/QuizList.teacher.css'; 
import '../pages/styles/ClassList.css'; 
import logo from '../assets/image/E.png'; 
import defaultAvatar from '../assets/image/avata.avif'; 
import CreateClassModal from '../components/CreateClassModal';
import ImportExcelModal from '../pages/ImportExcelModal'; // 🟢 IMPORT MỚI
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Import Icons
import { 
    FaSearch, FaPlus, FaFilter, FaArchive, FaEllipsisH, FaChalkboardTeacher,
    FaUserCircle, FaMoon, FaSun, FaSyncAlt, FaSignOutAlt
} from 'react-icons/fa';
import { MdFileDownload, MdFormatListNumbered } from "react-icons/md";
import { BiChevronDown } from "react-icons/bi";

const sidebarItems = [
    { name: 'Cá nhân', icon: '👤', path: '/teacher/profile' },
    { name: 'Khám phá đề thi', icon: '🔍', path: '/explore' },
    { name: 'Quản lý', icon: '⚙️', subItems: [
        { name: 'Bài tập', icon: '📝', path: '/teacher/exercises', active: false },
        { name: 'Đề thi', icon: '📄', path: '/teacher/quiz-list', active: false },
        { name: 'Lớp học', icon: <FaChalkboardTeacher />, path: '/teacher/class-list', active: true },
        { name: 'Chuyên mục', icon: '📚', path: '/categories' },
        { name: 'Cài đặt', icon: '🔧', path: '/settings' },
    ]},
];

const ClassList = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState({ fullName: 'Người dùng', avatar: defaultAvatar, role: 'user' });
    const [classes, setClasses] = useState([]);
    
    // State cho Menu và Modal
    const [showAddMenu, setShowAddMenu] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false); // 🟢 MODAL IMPORT EXCEL

    // State cho Dropdown User
    const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

    // 🟢 STATE CHẾ ĐỘ TỐI
    const [darkMode, setDarkMode] = useState(() => {
        return localStorage.getItem('darkMode') === 'true';
    });

    useEffect(() => {
        fetchUserInfo();
        fetchClasses(); 

        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsUserDropdownOpen(false);
            }
            if (!event.target.closest('.add-menu-wrapper')) {
                setShowAddMenu(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (darkMode) {
            document.body.classList.add('dark-mode');
        } else {
            document.body.classList.remove('dark-mode');
        }
        localStorage.setItem('darkMode', darkMode);
    }, [darkMode]);

    const fetchUserInfo = async () => {
        try {
            const res = await api.get('/auth/check', { withCredentials: true });
            if (res.data && res.data.isAuthenticated) {
                const u = res.data.user;
                setUser({
                    fullName: u.full_name || "Người dùng",
                    avatar: u.avatar || defaultAvatar,
                    role: u.role || 'user'
                });
            }
        } catch (error) {
            console.error("Lỗi lấy thông tin user:", error);
        }
    };

    const fetchClasses = async () => {
        try {
            const res = await getMyClasses();
            if (res && res.success) {
                const formattedData = res.data.map(c => ({
                    id: c.id,
                    name: c.name,
                    year: c.school_year,
                    count: c.student_count || 0 
                }));
                setClasses(formattedData);
            }
        } catch (error) {
            console.error("Lỗi tải lớp:", error);
        }
    };

    const handleNavigate = (path) => {
        if (path) navigate(path);
    };

    const handleSaveClass = async (newClassData) => {
        try {
            const res = await createClass(newClassData);
            if (res && res.success) {
                toast.success("Tạo lớp thành công!");
                setIsModalOpen(false);
                fetchClasses(); 
            } else {
                toast.error("Tạo thất bại");
            }
        } catch (error) {
            toast.error("Lỗi server");
        }
    };

    // 🟢 XỬ LÝ IMPORT TỪ EXCEL
    const handleImportFromExcel = async (classData) => {
        try {
            console.log('📤 Đang gửi dữ liệu lớp từ Excel:', classData);

            // 🔥 FIX: Gọi đúng API endpoint của server
            const res = await fetch('http://localhost:8081/api/classes/create-with-students', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(classData),
                credentials: 'include' // Gửi kèm cookies để authenticate
            });

            const result = await res.json();

            if (result.success) {
                const { added_students, skipped_students } = result.data;
                
                toast.success(
                    `✅ Tạo lớp "${classData.name}" thành công!\n` +
                    `Đã thêm: ${added_students} học sinh\n` +
                    (skipped_students > 0 ? `Bỏ qua: ${skipped_students} học sinh` : ''),
                    { autoClose: 5000 }
                );
                
                setIsImportModalOpen(false);
                fetchClasses(); 
            } else {
                toast.error(result.message || "Tạo lớp thất bại");
            }
        } catch (error) {
            console.error("❌ Lỗi import Excel:", error);
            toast.error("Lỗi server khi tạo lớp. Vui lòng thử lại!");
        }
    };

    const handleLogout = async () => {
        try {
            await api.post('/auth/logout');
            toast.success("Đăng xuất thành công");
            navigate('/login'); 
        } catch (error) {
            console.error("Lỗi đăng xuất", error);
            toast.error("Đăng xuất thất bại");
        }
    };

    const handleRefresh = () => {
        window.location.reload();
    };

    const getUserRoleName = (role) => {
        const r = role ? role.toLowerCase() : '';
        if (r === 'teacher' || r === 'admin' || r === 'general_user') {
            return 'Giáo viên';
        }
        return 'Học sinh/Sinh viên';
    };

    return (
        <div className={`classlist-dashboard ${darkMode ? 'dark' : ''}`}>
            <ToastContainer position="top-right" autoClose={3000} />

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
                    
                    <div className="header-user-dropdown" ref={dropdownRef} style={{position: 'relative'}}>
                        <img 
                            src={user.avatar} 
                            alt="Avatar" 
                            className="header-avatar" 
                            onError={(e) => e.target.src = defaultAvatar}
                            onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                            style={{cursor: 'pointer', border: isUserDropdownOpen ? '2px solid #1e3a8a' : '2px solid transparent'}}
                        />
                        
                        {isUserDropdownOpen && (
                            <div className="user-dropdown-menu">
                                <div className="dropdown-header">
                                    <div className="user-name">{user.fullName}</div>
                                    <div className="user-role">{getUserRoleName(user.role)}</div>
                                </div>
                                <div className="dropdown-divider"></div>
                                
                                <div className="dropdown-item" onClick={() => navigate('/teacher/profile')}>
                                    <FaUserCircle className="item-icon" /> Tài khoản của tôi
                                </div>

                                <div className="dropdown-item" onClick={() => setDarkMode(!darkMode)}>
                                    {darkMode ? (
                                        <><FaSun className="item-icon" style={{color: '#f59e0b'}} /> Chế độ sáng</>
                                    ) : (
                                        <><FaMoon className="item-icon" /> Chế độ tối</>
                                    )}
                                </div>

                                <div className="dropdown-item" onClick={handleRefresh}>
                                    <FaSyncAlt className="item-icon" /> Refresh
                                </div>
                                <div className="dropdown-divider"></div>
                                <div className="dropdown-item text-red" onClick={handleLogout}>
                                    <FaSignOutAlt className="item-icon" /> Đăng xuất
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            <div className="classlist-body">
                <nav className="main-sidebar">
                    {sidebarItems.map((item, index) => (
                        <div key={index} className="sidebar-item-group">
                            <div className={`sidebar-item ${item.subItems ? 'parent' : ''}`} onClick={() => handleNavigate(item.path)}>
                                {item.icon} {item.name}
                            </div>
                            {item.subItems && (
                                <div className="submenu">
                                    {item.subItems.map((sub, subIndex) => (
                                        <div 
                                            key={subIndex} 
                                            className={`sidebar-subitem ${sub.active ? 'active' : ''}`}
                                            onClick={() => handleNavigate(sub.path)}
                                        >
                                            {sub.icon} {sub.name}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </nav>

                <main className="class-list-content">
                    <div className="class-header-row">
                        <h2 className="page-title">Danh sách lớp</h2>
                        <div className="class-actions">
                            <div className="add-menu-wrapper">
                                <button className="btn-add-new" onClick={() => setShowAddMenu(!showAddMenu)}>
                                    <FaPlus /> Thêm
                                </button>
                                {showAddMenu && (
                                    <div className="add-dropdown-menu">
                                        <div className="menu-item" onClick={() => { 
                                            setShowAddMenu(false); 
                                            setIsModalOpen(true); 
                                        }}>
                                            <span>+</span> Tạo lớp học
                                        </div>
                                        
                                        {/* 🟢 NÚT IMPORT TỪ EXCEL */}
                                        <div className="menu-item" onClick={() => { 
                                            setShowAddMenu(false); 
                                            setIsImportModalOpen(true); 
                                        }}>
                                            <span>📊</span> Tạo lớp từ Excel
                                        </div>
                                        
                                        <div className="menu-item"><span>+</span> Tạo lớp cho khóa mới</div>
                                    </div>
                                )}
                            </div>

                            <button className="btn-white"><MdFormatListNumbered /> Đánh số báo danh</button>
                            <button className="btn-white"><MdFileDownload /> Tải danh sách lớp</button>
                            <button className="btn-white"><FaFilter /> Bộ lọc</button>
                            <button className="btn-white"><FaArchive /> Lưu trữ</button>
                        </div>
                    </div>

                    <div className="class-search-bar">
                        <input type="text" placeholder="Tìm kiếm theo tên lớp" />
                        <FaSearch className="search-icon-inside" />
                    </div>

                    <div className="class-group-section">
                        <div className="group-title">
                            <BiChevronDown /> Khác ({classes.length} lớp)
                        </div>
                        <div className="class-grid">
                            {classes.length === 0 ? (
                                <p style={{color:'#999', fontStyle:'italic'}}>Chưa có lớp nào.</p>
                            ) : (
                                classes.map((cls) => (
                                    <div key={cls.id} className="class-card" onClick={() => navigate(`/class/detail/${cls.id}`)}>
                                        <div className="card-top">
                                            <h4 className="class-name">{cls.name}</h4>
                                            <FaEllipsisH className="more-options" />
                                        </div>
                                        <div className="card-bottom">
                                            <span>Sĩ số: {cls.count}</span>
                                            <span>Năm học: {cls.year}</span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </main>
            </div>

            {/* Modal tạo lớp thủ công */}
            <CreateClassModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)}
                onSave={handleSaveClass}
            />

            {/* 🟢 Modal Import từ Excel */}
            <ImportExcelModal 
                isOpen={isImportModalOpen} 
                onClose={() => setIsImportModalOpen(false)}
                onImport={handleImportFromExcel}
            />
        </div>
    );
};

export default ClassList;