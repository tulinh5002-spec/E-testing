import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { getClassDetail, addStudentsToClass, getClassAssignments } from '../api';
import '../pages/styles/QuizList.teacher.css';
import '../pages/styles/ClassDetail.css';
import '../pages/styles/QuizDetail.css';
import '../pages/styles/QuizSettings.css';
import QuizLeaderboard from './QuizLeaderboard';

// 1. IMPORT THƯ VIỆN EXCEL
import * as XLSX from 'xlsx'; 

import logo from '../assets/image/E.png';
import defaultAvatar from '../assets/image/avata.avif';
import AddStudentModal from '../components/AddStudentModal';
import EditStudentModal from '../components/EditStudentModal';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import {
    FaSearch, FaPlus, FaCog, FaUserGraduate, FaFileAlt,
    FaNewspaper, FaChartBar, FaQrcode, FaChalkboardTeacher,
    FaBars, FaChevronLeft, FaFileContract, FaCalendarAlt, FaChevronDown,
    FaPen, FaTrash, FaShareAlt, FaHistory, FaTrophy, FaChartLine, FaRegCopy, FaTrashAlt,
    FaVenus, FaMars, FaPhoneAlt, FaEnvelope, 
    FaFileExport
} from 'react-icons/fa';
import { BiLeftArrowAlt, BiBookContent } from "react-icons/bi";

// IMPORT CÁC COMPONENT CON
import QuizSettings from './QuizSettings';
import QuizStatistics from './QuizStatistics';

const InternalHistory = () => <div style={{ padding: '20px', background: 'white', borderRadius: '8px' }}><h3>🕒 Nhật ký hoạt động (Đang cập nhật)</h3></div>;

const sidebarItems = [
    { name: 'Cá nhân', icon: '👤' },
    { name: 'Khám phá đề thi', icon: '🔍' },
    {
        name: 'Quản lý', icon: '⚙️', subItems: [
            { name: 'Bài tập', icon: '📝', path: '/teacher/exercises', active: false },
            { name: 'Đề thi', icon: '📄', path: '/teacher/quiz-list', active: false },
            { name: 'Lớp học', icon: <FaChalkboardTeacher />, path: '/teacher/class-list', active: true },
            { name: 'Chuyên mục', icon: '📚', path: '/categories' },
            { name: 'Cài đặt', icon: '🔧', path: '/settings' },
        ]
    },
];

const ClassDetail = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const [user, setUser] = useState({ fullName: 'Người dùng', avatar: defaultAvatar });
    const [activeTab, setActiveTab] = useState('students');
    const [classInfo, setClassInfo] = useState({ name: 'Đang tải...', year: '...' });
    const [students, setStudents] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(true);

    // --- STATE CHO CHI TIẾT BÀI TẬP ---
    const [selectedQuiz, setSelectedQuiz] = useState(null);
    const [quizSubmissions, setQuizSubmissions] = useState([]);
    const [quizLoading, setQuizLoading] = useState(false);

    // --- STATE TÌM KIẾM ---
    const [searchTerm, setSearchTerm] = useState('');
    const [assignmentSearchTerm, setAssignmentSearchTerm] = useState('');

    // --- STATE SỬA SINH VIÊN ---
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [studentToEdit, setStudentToEdit] = useState(null);

    const totalExercises = assignments.filter(a => a.type === 'practice').length;
    const totalQuizzes = assignments.filter(a => a.type !== 'practice').length;

    useEffect(() => {
        fetchUserInfo();
        fetchClassData();
        fetchAssignments();
    }, [id]);

    useEffect(() => {
        if (students.length > 0 && assignments.length > 0) {
            fetchStudentProgress();
        }
    }, [students.length, assignments.length]);

    // 🟢 HÀM XỬ LÝ XUẤT EXCEL (TỔNG HỢP)
    const handleExportExcel = () => {
        if (students.length === 0) {
            toast.warn("Danh sách học sinh trống, không thể xuất file!");
            return;
        }

        const dataToExport = students.map((st, index) => {
            const row = {
                "STT": index + 1,
                "Họ và tên": st.full_name,
                "Giới tính": st.gender === 'female' ? 'Nữ' : 'Nam',
                "Mã sinh viên": st.student_code || "",
                "Số điện thoại": st.phone || "",
                "Email": st.email || "",
            };

            // Điểm từng bài
            assignments.forEach(assign => {
                const score = st.scores?.[assign.id];
                row[assign.title] = (score !== undefined && score !== null) ? Number(score) : 0;
            });

            // Tổng kết
            row["Tổng bài tập"] = `${st.completed_exercises || 0}/${totalExercises}`;
            row["Tổng đề thi"] = `${st.completed_quizzes || 0}/${totalQuizzes}`;

            return row;
        });

        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Bang_Diem_Tong_Hop");

        // Điều chỉnh độ rộng cột
        const wscols = [
            {wch: 5}, {wch: 25}, {wch: 8}, {wch: 15}, {wch: 15}, {wch: 25} 
        ];
        assignments.forEach(() => wscols.push({wch: 20}));
        worksheet["!cols"] = wscols;

        const fileName = `Bang_Diem_Tong_Hop_${classInfo.name.replace(/\s+/g, '_')}.xlsx`;
        XLSX.writeFile(workbook, fileName);
        toast.success("Xuất bảng điểm tổng hợp thành công!");
    };

    const isFemale = (gender) => {
        if (!gender) return false;
        const g = gender.toLowerCase();
        return g === 'female' || g === 'nữ' || g === 'nu';
    };

    const filteredStudents = students.filter((st) => {
        const term = searchTerm.toLowerCase();
        return (
            (st.full_name && st.full_name.toLowerCase().includes(term)) || 
            (st.email && st.email.toLowerCase().includes(term)) ||         
            (st.student_code && st.student_code.toLowerCase().includes(term))
        );
    });

    const filteredAssignments = assignments.filter((item) => 
        item.title.toLowerCase().includes(assignmentSearchTerm.toLowerCase())
    );

    const fetchUserInfo = async () => {
        try {
            const res = await api.get('/auth/check', { withCredentials: true });
            if (res.data?.isAuthenticated) {
                const u = res.data.user;
                setUser({ fullName: u.full_name || "Người dùng", avatar: u.avatar || defaultAvatar });
            }
        } catch (error) { console.error("Lỗi lấy user:", error); }
    };

    const fetchClassData = async () => {
        try {
            const res = await getClassDetail(id);
            if (res?.success) {
                setClassInfo(res.classData);
                const sortedStudents = (res.students || []).sort((a, b) => {
                    const nameA = a.full_name ? a.full_name.trim().split(' ').pop().toLowerCase() : '';
                    const nameB = b.full_name ? b.full_name.trim().split(' ').pop().toLowerCase() : '';
                    if (nameA < nameB) return -1;
                    if (nameA > nameB) return 1;
                    return (a.full_name || '').localeCompare(b.full_name || '');
                });
                setStudents(sortedStudents);
            }
        } catch (error) { console.error("Lỗi tải chi tiết lớp:", error); }
    };

    const fetchAssignments = async () => {
        try {
            const res = await getClassAssignments(id);
            if (res?.success) setAssignments(res.data);
        } catch (error) { console.error("Lỗi tải bài tập:", error); }
    };

    // 🟢 LẤY ĐIỂM CHI TIẾT
    const fetchStudentProgress = async () => {
        try {
            const progressMap = {};
            students.forEach(s => { 
                progressMap[s.email] = { exercises: 0, quizzes: 0, scores: {} }; 
            });

            const promises = assignments.map(async (assign) => {
                try {
                    const res = await api.get(`/quizzes/${assign.id}/submissions`);
                    if (res.data?.success) {
                        const bestScores = {}; 
                        res.data.data.forEach(sub => {
                            if (!progressMap[sub.email]) return; 
                            const currentBest = bestScores[sub.email] || -1;
                            if (Number(sub.score) > currentBest) {
                                bestScores[sub.email] = Number(sub.score);
                            }
                        });

                        Object.keys(bestScores).forEach(email => {
                            const score = bestScores[email];
                            progressMap[email].scores[assign.id] = score;
                            if (assign.type === 'practice') {
                                progressMap[email].exercises += 1;
                            } else {
                                progressMap[email].quizzes += 1;
                            }
                        });
                    }
                } catch (err) { console.warn(`Lỗi lấy bài nộp ID: ${assign.id}`, err); }
            });

            await Promise.all(promises);

            setStudents(prev => prev.map(s => ({
                ...s,
                completed_exercises: progressMap[s.email]?.exercises || 0,
                completed_quizzes: progressMap[s.email]?.quizzes || 0,
                scores: progressMap[s.email]?.scores || {}
            })));

        } catch (error) { console.error("Lỗi tính tiến độ:", error); }
    };

    const handleEditClick = (student) => {
        setStudentToEdit(student);
        setIsEditModalOpen(true);
    };

    const handleUpdateStudent = async (updatedData) => {
        try {
            const res = await api.put(`/classes/${id}/students/${updatedData.id}`, updatedData);
            if (res.data?.success) {
                toast.success("Cập nhật thông tin thành công!");
                setStudents(students.map(st => st.id === updatedData.id ? { ...st, ...updatedData } : st));
                setIsEditModalOpen(false);
            } else {
                toast.error(res.data?.message || "Lỗi cập nhật.");
            }
        } catch (error) {
            console.error("Update error:", error);
            toast.error("Lỗi server khi cập nhật.");
        }
    };

    const handleDeleteStudent = async (studentId) => {
        if (!window.confirm("Bạn có chắc chắn muốn xóa học sinh này khỏi lớp?")) return;
        try {
            const res = await api.delete(`/classes/${id}/students/${studentId}`);
            if (res.data?.success) {
                toast.success("Đã xóa học sinh khỏi lớp.");
                setStudents(students.filter(st => st.id !== studentId));
            } else {
                toast.error(res.data?.message || "Không thể xóa.");
            }
        } catch (error) {
            console.error("Delete error:", error);
            toast.error("Lỗi server khi xóa.");
        }
    };

    const handleOpenQuizDetail = async (quiz) => {
        setSelectedQuiz(quiz);
        setQuizSubmissions([]);
        setQuizLoading(true);
        try {
            const res = await api.get(`/quizzes/${quiz.id}/submissions`);
            if (res.data?.success) {
                const classStudentEmails = students.map(s => s.email);
                const filteredList = res.data.data.filter(sub => classStudentEmails.includes(sub.email));
                const uniqueMap = {};
                filteredList.forEach((sub) => {
                    const key = sub.email;
                    if (!uniqueMap[key] || Number(sub.score) > Number(uniqueMap[key].score)) uniqueMap[key] = sub;
                });
                const final = Object.values(uniqueMap).sort((a, b) => b.score - a.score);
                setQuizSubmissions(final);
            }
        } catch (error) { toast.error("Lỗi tải danh sách bài làm."); }
        finally { setQuizLoading(false); }
    };

    const handleDeleteQuiz = async (quizId) => {
        if (!window.confirm("Bạn có chắc chắn muốn xóa đề thi này khỏi lớp học?")) return;
        try {
            await api.delete(`/quizzes/${quizId}`);
            toast.success("Đã xóa đề thi!");
            setSelectedQuiz(null);
            fetchAssignments();
        } catch (err) { toast.error("Lỗi server!"); }
    };

    const handleAddStudents = async (emails) => {
        try {
            const res = await addStudentsToClass(id, emails);
            if (res?.success) {
                toast.success(res.message);
                setIsAddModalOpen(false);
                fetchClassData();
            } else { toast.warn(res.message || "Không thêm được học sinh nào."); }
        } catch (error) { toast.error("Lỗi server khi thêm học sinh."); }
    };

    // Format helpers
    const formatDateTime = (d) => d ? new Date(d).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '...';
    const formatDuration = (s) => `${Math.floor(s / 60)}p ${s % 60}s`;
    const formatGroupDate = (dateString) => {
        if (!dateString || dateString === 'unknown') return "Ngày không xác định";
        const parts = dateString.split('-');
        if (parts.length !== 3) return dateString;
        const date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        const days = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
        return `${days[date.getDay()]}, Ngày ${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
    };

    const getStatusInfo = (item) => {
        const now = new Date();
        const end = item.end_time ? new Date(item.end_time) : null;
        if (item.status !== 'published' || (end && now > end)) return { text: 'Đã đóng', class: 'closed' };
        return { text: 'Đang mở', class: 'open' };
    };

    const groupAssignmentsByDate = (list) => {
        const groups = {};
        list.forEach(item => {
            let dateKey = 'unknown';
            if (item.created_at) {
                const d = new Date(item.created_at);
                dateKey = !isNaN(d.getTime()) ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : 'unknown';
            }
            if (!groups[dateKey]) groups[dateKey] = [];
            groups[dateKey].push(item);
        });
        return Object.keys(groups).sort((a, b) => (a === 'unknown' ? 1 : b === 'unknown' ? -1 : new Date(b) - new Date(a))).map(date => ({ date, items: groups[date] }));
    };

    const exercisesList = filteredAssignments.filter(item => item.type === 'practice');
    const examsList = filteredAssignments.filter(item => item.type !== 'practice');
    const groupedExercises = groupAssignmentsByDate(exercisesList);
    const groupedExams = groupAssignmentsByDate(examsList);

    const AssignmentCard = ({ item }) => {
        const status = getStatusInfo(item);
        return (
            <div className="assignment-card" onClick={() => handleOpenQuizDetail(item)}>
                <div className="card-left">
                    <div className={`card-icon ${item.type === 'practice' ? 'practice' : ''}`}><FaFileContract /></div>
                    <div className="card-info">
                        <h4>{item.title}</h4>
                        <div className="card-meta-row"><span><FaCalendarAlt size={12} color="#666" /> Hạn: {item.end_time ? formatDateTime(item.end_time) : 'Vô thời hạn'}</span></div>
                    </div>
                </div>
                <div className="card-right">
                    <span className={`status-badge ${status.class}`}>{status.text}</span>
                    <span className="submission-count">Đã nộp: <strong>{item.submitted_count}/{students.length}</strong></span>
                </div>
            </div>
        );
    };

    // 🔥🔥 COMPONENT CHI TIẾT BÀI TẬP (NHÚNG) - CÓ CHỨC NĂNG XUẤT ĐIỂM RIÊNG 🔥🔥
    const QuizDetailEmbedded = ({ quiz, submissions, loading, onBack }) => {
        const [currentView, setCurrentView] = useState('overview');
        const [isEmbeddedMenuOpen, setIsEmbeddedMenuOpen] = useState(true);

        const handleBack = () => {
            if (currentView !== 'overview') setCurrentView('overview');
            else onBack();
        };

        // 🟢 HÀM XUẤT EXCEL CHO 1 BÀI TẬP DUY NHẤT
        const handleExportSingleQuizExcel = () => {
            if (students.length === 0) {
                toast.warn("Lớp chưa có học sinh nào!");
                return;
            }

            const exportData = students.map((st, index) => {
                // Tìm xem học sinh này có bài nộp trong danh sách submissions không
                const sub = submissions.find(s => s.email === st.email); 

                return {
                    "STT": index + 1,
                    "Họ và tên": st.full_name,
                    "Mã SV": st.student_code || "",
                    "Email": st.email,
                    "Trạng thái": sub ? "Đã nộp" : "Chưa làm",
                    "Điểm số": sub ? Number(sub.score) : 0, // Nếu chưa làm thì điểm = 0
                    "Thời gian làm": sub ? formatDuration(sub.time_taken) : "",
                    "Thời gian nộp": sub ? formatDateTime(sub.submitted_at) : ""
                };
            });

            const worksheet = XLSX.utils.json_to_sheet(exportData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Bang_Diem_Chi_Tiet");

            worksheet["!cols"] = [
                { wch: 5 }, { wch: 25 }, { wch: 15 }, { wch: 30 }, { wch: 15 }, { wch: 10 }, { wch: 15 }, { wch: 20 }
            ];

            const fileName = `Diem_${quiz.title.replace(/\s+/g, '_')}.xlsx`;
            XLSX.writeFile(workbook, fileName);
            toast.success(`Đã xuất bảng điểm cho bài: ${quiz.title}`);
        };

        const renderRightContent = () => {
            const classEmails = students.map(s => s.email);
            switch (currentView) {
                case 'settings': return <QuizSettings quizIdProp={quiz.id} isEmbedded={true} />;
                case 'stats': return <QuizStatistics quizIdProp={quiz.id} isEmbedded={true} filterByEmails={classEmails} />;
                case 'leaderboard': return <QuizLeaderboard quizIdProp={quiz.id} isEmbedded={true} filterByEmails={classEmails} />;
                case 'history': return <InternalHistory />;
                case 'overview':
                default:
                    return (
                        <>
                            <div className="right-toolbar" style={{ position: 'sticky', top: 0, zIndex: 10, background: '#f4f6f8', paddingBottom: '10px' }}>
                                <button className="btn-icon-square" onClick={() => setIsEmbeddedMenuOpen(!isEmbeddedMenuOpen)}><FaBars /></button>
                                <div className="search-input-wrapper"><input type="text" placeholder="Tìm kiếm" /><FaSearch className="search-icon-small" /></div>
                            </div>
                            <h4 className="list-title" style={{ margin: '10px 0' }}>Danh sách đã thi ({submissions.length})</h4>
                            {loading ? <p>Đang tải...</p> : (
                                <div className="submission-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '15px' }}>
                                    {submissions.map((sub) => (
                                        <div key={sub.id} className="submission-card cursor-pointer" onClick={() => navigate(`/submission/${sub.id}`)} style={{ background: 'white', padding: '15px', borderRadius: '8px', border: '1px solid #eee', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                            <div className="sub-card-header" style={{ display: 'flex', gap: '10px' }}>
                                                <div className="sub-avatar-circle" style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#e3f2fd', color: '#1976d2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>{sub.full_name ? sub.full_name.charAt(0).toUpperCase() : "U"}</div>
                                                <div className="sub-user-info"><h4 className="sub-name" style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>{sub.full_name}</h4><span className="sub-score" style={{ fontSize: '13px', color: '#1976d2', fontWeight: 'bold' }}>Điểm: {Number(sub.score).toFixed(2)}</span></div>
                                            </div>
                                            <div className="sub-card-body" style={{ fontSize: '12px', color: '#666', borderTop: '1px solid #f0f0f0', paddingTop: '8px' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}><span>Thời gian làm:</span><span style={{ fontWeight: 500 }}>{formatDuration(sub.time_taken)}</span></div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Nộp lúc:</span><span style={{ fontWeight: 500 }}>{formatDateTime(sub.submitted_at)}</span></div>
                                            </div>
                                            <div className="sub-row-link" style={{ borderTop: '1px solid #f0f0f0', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}><span>Nhận xét:</span><FaPen size={12} color="#1976d2" /></div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    );
            }
        };

        return (
            <div className="quiz-detail-embedded" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
                <div style={{ marginBottom: '15px', flexShrink: 0 }}><button className="btn-back-text" onClick={handleBack}><BiLeftArrowAlt size={20} /> {currentView === 'overview' ? 'Quay lại danh sách bài tập' : 'Quay lại chi tiết bài thi'}</button></div>
                <div className="detail-layout" style={{ display: 'flex', gap: '20px', alignItems: 'flex-start', paddingBottom: '20px', position: 'relative' }}>
                    {isEmbeddedMenuOpen && (
                        <div className="detail-sidebar-left" style={{ width: '300px', flexShrink: 0, transition: 'all 0.3s ease' }}>
                            <div className="quiz-info-card">
                                <div className="quiz-header-row"><div className="icon-file-orange">📄</div><h3 className="quiz-title-large" style={{ fontSize: '16px' }}>{quiz.title}</h3></div>
                                <div className="quiz-meta-list"><p>📅 Ngày tạo: {formatDateTime(quiz.created_at)}</p><p>👤 Người tạo: {user.fullName}</p><p>📝 Số lượt làm: {quiz.submitted_count}</p></div>
                                <div className="quiz-action-row"><button className="btn-outline-primary"><FaRegCopy /> Copy link</button><button className="btn-outline-gray"><FaShareAlt /> Chia sẻ</button></div>
                            </div>
                            
                            <div className="quiz-menu-list" style={{ marginTop: '15px' }}>
                                <div className="menu-group-title">Menu</div>
                                <div className={`menu-item ${currentView === 'settings' ? 'active-menu' : ''}`} onClick={() => setCurrentView('settings')}>
                                    <FaCog className="menu-icon" /> Cài đặt
                                </div>
                                
                                {/* 🟢 NÚT XUẤT ĐIỂM RIÊNG LẺ */}
                                <div className="menu-item" onClick={handleExportSingleQuizExcel} style={{cursor: 'pointer', color: '#16a34a', fontWeight: '500'}}>
                                    <FaFileExport className="menu-icon" /> Xuất bảng điểm
                                </div>

                                <div className={`menu-item ${currentView === 'stats' ? 'active-menu' : ''}`} onClick={() => setCurrentView('stats')}>
                                    <FaChartLine className="menu-icon" /> Thống kê
                                </div>
                                <div className={`menu-item ${currentView === 'history' ? 'active-menu' : ''}`} onClick={() => setCurrentView('history')}>
                                    <FaHistory className="menu-icon" /> Nhật ký hoạt động
                                </div>
                                <div className={`menu-item ${currentView === 'leaderboard' ? 'active-menu' : ''}`} onClick={() => setCurrentView('leaderboard')}>
                                    <FaTrophy className="menu-icon" /> Bảng xếp hạng
                                </div>
                                <div className="menu-item text-red" onClick={() => handleDeleteQuiz(quiz.id)}>
                                    <FaTrashAlt className="menu-icon" /> Xóa
                                </div>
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
            <ToastContainer position="top-right" autoClose={2000} />
            <header className="main-header"><div className="header-branding"><img src={logo} alt="Logo" className="header-logo" /><span className="user-name-display">{user.fullName}</span></div>
                <div className="header-search-box"><input type="text" placeholder="Tìm kiếm..." /><button className="search-icon-btn">🔍</button></div>
                <div className="header-actions"><button className="btn-error">Báo lỗi</button><img src={user.avatar} alt="Avatar" className="header-avatar" onError={(e) => e.target.src = defaultAvatar} /></div>
            </header>
            <div className="main-content-area">
                <nav className="main-sidebar">
                    {sidebarItems.map((item, index) => (
                        <div key={index} className="sidebar-item-group">
                            <div className={`sidebar-item ${item.subItems ? 'parent' : ''}`} onClick={() => item.path && navigate(item.path)} style={{ cursor: 'pointer' }}>{item.icon} {item.name}</div>
                            {item.subItems && <div className="submenu">{item.subItems.map((sub, i) => (<div key={i} className={`sidebar-subitem ${sub.active ? 'active' : ''}`} onClick={() => sub.path && navigate(sub.path)} style={{ cursor: 'pointer' }}>{sub.icon} {sub.name}</div>))}</div>}
                        </div>
                    ))}
                </nav>
                <main className="class-detail-container">
                    {!selectedQuiz && (
                        <div className="class-header-unified" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px', minHeight: '40px' }}>
                            <button className="btn-back-text" onClick={() => navigate(-1)} style={{ position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '14px', color: '#555', fontWeight: 600 }}><BiLeftArrowAlt size={20} /> Quay lại</button>
                            <div className="class-title-box" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><h2 style={{ margin: 0, fontSize: '22px', color: '#333', fontWeight: 700 }}>{classInfo.name} <span className="year" style={{ fontWeight: 400, fontSize: '18px', color: '#666' }}>({classInfo.school_year})</span></h2><FaQrcode className="qr-icon" style={{ fontSize: '24px', color: '#1e3a8a', cursor: 'pointer' }} /></div>
                        </div>
                    )}
                    <div className="class-layout-flex">
                        {!selectedQuiz && (
                            <div className={`class-menu-sidebar ${isMenuOpen ? 'open' : 'closed'}`}>
                                <div className="menu-toggle-header"><span className="menu-title">Menu Lớp Học</span><button className="btn-close-menu" onClick={() => setIsMenuOpen(false)}><FaChevronLeft /></button></div>
                                <div className={`class-menu-item ${activeTab === 'students' ? 'active' : ''}`} onClick={() => setActiveTab('students')}><FaUserGraduate /> Danh sách học sinh</div>
                                <div className={`class-menu-item ${activeTab === 'assignments' ? 'active' : ''}`} onClick={() => { setActiveTab('assignments'); fetchAssignments(); }}><FaFileAlt /> Bài tập, đề thi</div>
                                <div className="class-menu-item"><FaNewspaper /> Bảng tin</div><div className="class-menu-item"><FaChartBar /> Bảng điểm</div><div className="class-menu-item"><BiBookContent /> Khóa học trong lớp</div>
                            </div>
                        )}
                        <div className="class-content-right">
                            {!isMenuOpen && !selectedQuiz && <div style={{ marginBottom: '20px' }}><button className="btn-open-menu-fixed" onClick={() => setIsMenuOpen(true)}><FaBars /></button></div>}
                            {selectedQuiz ? <QuizDetailEmbedded quiz={selectedQuiz} submissions={quizSubmissions} loading={quizLoading} onBack={() => setSelectedQuiz(null)} /> : (
                                <>{activeTab === 'students' && (
                                    <>
                                        <div className="class-action-toolbar">
                                            <div className="toolbar-left-group">
                                                {!isMenuOpen && <button className="btn-icon-square" onClick={() => setIsMenuOpen(true)}><FaBars /></button>}
                                                <div className="search-student-box">
                                                    <input 
                                                        type="text" 
                                                        placeholder="Tìm học sinh..." 
                                                        value={searchTerm} 
                                                        onChange={(e) => setSearchTerm(e.target.value)} 
                                                    />
                                                    <FaSearch className="search-icon-small" />
                                                </div>
                                            </div>
                                            <div className="action-buttons-group">
                                                {/* NÚT XUẤT EXCEL TỔNG HỢP */}
                                                <button className="btn-blue-solid" onClick={handleExportExcel} style={{backgroundColor: '#16a34a'}}>
                                                    <FaFileExport /> Xuất bảng điểm
                                                </button>
                                                <button className="btn-blue-solid" onClick={() => setIsAddModalOpen(true)}>
                                                    <FaPlus /> Thêm học sinh
                                                </button>
                                                <button className="btn-icon-only"><FaCog /></button>
                                            </div>
                                        </div>
                                        <div className="student-list-wrapper">
                                            <div className="student-table-header">
                                                <div className="col-check"><input type="checkbox" /></div>
                                                <div className="col-stt">STT</div>
                                                <div className="col-info" style={{ flex: 2 }}>Họ và tên</div>
                                                <div className="col-stat">Bài tập đã làm</div>
                                                <div className="col-stat">Đề thi đã làm</div>
                                                <div className="col-action">Hành động</div>
                                            </div>
                                            <div className="student-table-body">
                                                {filteredStudents.length === 0 ? <p className="empty-msg" style={{ padding: '20px', textAlign: 'center' }}>Không tìm thấy học sinh nào.</p> : (
                                                    filteredStudents.map((st, idx) => (
                                                        <div key={st.id} className="student-row">
                                                            <div className="col-check"><input type="checkbox" /></div>
                                                            <div className="col-stt-box"><span className="stt-box">{idx + 1}</span></div>
                                                            
                                                            <div className="col-info-detail">
                                                                <div className="avatar-circle">
                                                                    {st.full_name ? st.full_name.charAt(0).toUpperCase() : 'U'}
                                                                    <span className="status-dot"></span>
                                                                </div>
                                                                <div className="info-text">
                                                                    <div style={{display: 'flex', alignItems: 'center', gap: '5px'}}>
                                                                        <span className="st-name">{st.full_name}</span>
                                                                        {isFemale(st.gender) ? (
                                                                            <FaVenus size={13} color="#ec4899" title="Nữ"/> 
                                                                        ) : (
                                                                            <FaMars size={13} color="#3b82f6" title="Nam"/>
                                                                        )}
                                                                    </div>
                                                                    <span className="st-sub">Mã SV: {st.student_code || '---'}</span>
                                                                    <span className="st-sub" style={{display:'flex', alignItems:'center', gap:'3px'}}>
                                                                        <FaPhoneAlt size={10} color="#666"/> {st.phone || '---'}
                                                                    </span>
                                                                    <span className="st-sub" style={{display:'flex', alignItems:'center', gap:'3px'}}>
                                                                        <FaEnvelope size={10} color="#666"/> {st.email}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            <div className="col-stat-val">
                                                                <span style={{ fontWeight: 700, color: '#1e3a8a' }}>{st.completed_exercises || 0}</span> / {totalExercises}
                                                            </div>
                                                            <div className="col-stat-val">
                                                                <span style={{ fontWeight: 700, color: '#1e3a8a' }}>{st.completed_quizzes || 0}</span> / {totalQuizzes}
                                                            </div>
                                                            <div className="col-action-btns">
                                                                <button className="btn-action-small edit" onClick={() => handleEditClick(st)}><FaPen /> Sửa</button>
                                                                <button className="btn-action-small delete" onClick={() => handleDeleteStudent(st.id)}><FaTrash /> Xóa</button>
                                                            </div>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    </>
                                )}{activeTab === 'assignments' && (
                                    <div className="assignments-container">
                                        <div className="class-action-toolbar">
                                            <div className="toolbar-left-group">
                                                {!isMenuOpen && <button className="btn-icon-square" onClick={() => setIsMenuOpen(true)}><FaBars /></button>}
                                                <div className="search-student-box">
                                                    <input 
                                                        type="text" 
                                                        placeholder="Tìm bài tập, đề thi..." 
                                                        value={assignmentSearchTerm} 
                                                        onChange={(e) => setAssignmentSearchTerm(e.target.value)} 
                                                    />
                                                    <FaSearch className="search-icon-small" />
                                                </div>
                                            </div>
                                            <div className="action-buttons-group"><button className="btn-blue-solid" onClick={() => navigate('/teacher/create-quiz')}><FaPlus /> Giao bài mới</button></div>
                                        </div>
                                        <h3 className="section-main-title">Bài tập ({totalExercises})</h3>
                                        {groupedExercises.length > 0 ? (groupedExercises.map(group => (<div key={group.date} className="date-group"><div className="date-group-header"><FaChevronDown size={12} /> {formatGroupDate(group.date)}</div><div className="assignments-grid">{group.items.map(item => <AssignmentCard key={item.id} item={item} />)}</div></div>))) : (<p className="empty-msg">Chưa có bài tập nào.</p>)}
                                        <h3 className="section-main-title" style={{ marginTop: '30px' }}>Đề thi ({totalQuizzes})</h3>
                                        {groupedExams.length > 0 ? (groupedExams.map(group => (<div key={group.date} className="date-group"><div className="date-group-header"><FaChevronDown size={12} /> {formatGroupDate(group.date)}</div><div className="assignments-grid">{group.items.map(item => <AssignmentCard key={item.id} item={item} />)}</div></div>))) : (<p className="empty-msg">Chưa có đề thi nào.</p>)}
                                    </div>
                                )}</>
                            )}
                        </div>
                    </div>
                </main>
            </div>
            <AddStudentModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} onAdd={handleAddStudents} />
            <EditStudentModal 
                isOpen={isEditModalOpen} 
                onClose={() => setIsEditModalOpen(false)} 
                student={studentToEdit} 
                onSave={handleUpdateStudent} 
            />
        </div>
    );
};

export default ClassDetail;