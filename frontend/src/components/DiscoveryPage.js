// frontend/src/components/DiscoveryPage.js
import React, { useState, useEffect, useCallback } from 'react'; 
import { useNavigate } from 'react-router-dom';
import api from '../api'; 
import '../styles/QuizDiscovery.css';
import DashboardLayout from './DashboardLayout';

const DiscoveryPage = () => {
    const navigate = useNavigate();
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterLevel, setFilterLevel] = useState('All');

    const fetchDiscoveryQuizzes = useCallback(async () => {
        setLoading(true);
        try {
            console.log("🔍 Đang tải đề thi khám phá...");
            const response = await api.get('/discovery/list'); 
            console.log("📦 Dữ liệu nhận được:", response.data);
            
            if (response.data && response.data.success) {
                const quizData = response.data.data || [];
                
                // Chuẩn hóa dữ liệu giống QuizDiscovery
                const normalizedQuizzes = quizData.map((quiz, index) => {
                    // Xác định môn học từ tiêu đề
                    let subject = quiz.subject || 'Tổng hợp';
                    if (subject === 'TongHọp' || subject === 'TongHop') {
                        subject = 'Tổng hợp';
                    }
                    
                    // Tự động nhận diện môn học từ tiêu đề
                    const title = quiz.title || '';
                    if (title.includes('TIẾNG VIỆT') || title.includes('Tiếng Việt') || subject.includes('Tiếng Việt')) {
                        subject = 'Tiếng Việt';
                    } else if (title.includes('TOÁN') || title.includes('Toán') || subject.includes('Toán')) {
                        subject = 'Toán học';
                    } else if (title.includes('Toán rời rạc')) {
                        subject = 'Toán rời rạc';
                    } else if (title.includes('HÓA') || title.includes('Hóa')) {
                        subject = 'Hóa học';
                    } else if (title.includes('VẬT LÝ') || title.includes('Vật lý')) {
                        subject = 'Vật lý';
                    } else if (title.includes('LỊCH SỬ') || title.includes('Lịch sử')) {
                        subject = 'Lịch sử';
                    } else if (title.includes('ĐỊA LÝ') || title.includes('Địa lý')) {
                        subject = 'Địa lý';
                    }
                    
                    return {
                        id: quiz.id || `temp-${index}`,
                        title: quiz.title || `Đề thi khám phá ${index + 1}`,
                        subject: subject,
                        questions: quiz.questions || 25, // Giống QuizDiscovery
                        duration: quiz.duration_minutes || 60,
                        duration_minutes: quiz.duration_minutes || 60,
                        level: quiz.level || 'Đại học',
                        author: quiz.author || 'Hệ thống',
                        created_at: quiz.created_at,
                        status: 'available',
                        type: 'discovery'
                    };
                });
                
                console.log(`✅ Đã tải ${normalizedQuizzes.length} đề thi khám phá`);
                setQuizzes(normalizedQuizzes);
            } else {
                console.warn("⚠️ API không trả về success: true");
                setQuizzes([]);
            }
        } catch (error) {
            console.error("❌ Lỗi khi tải đề thi khám phá:", error);
            
            // Dữ liệu mẫu khi offline
            const sampleQuizzes = [
                {
                    id: 1,
                    title: 'Đề thi Toán THPT Quốc gia - 2024',
                    subject: 'Toán học',
                    questions: 25,
                    duration_minutes: 90,
                    level: 'THPT',
                    author: 'Bộ Giáo dục',
                    created_at: new Date().toISOString(),
                    status: 'available'
                },
                {
                    id: 2,
                    title: 'Bài tập Hóa học lớp 12',
                    subject: 'Hóa học',
                    questions: 25,
                    duration_minutes: 60,
                    level: 'THPT',
                    author: 'Giáo viên Nguyễn Văn A',
                    created_at: new Date().toISOString(),
                    status: 'available'
                },
                {
                    id: 3,
                    title: 'Đề kiểm tra Tiếng Việt lớp 5',
                    subject: 'Tiếng Việt',
                    questions: 25,
                    duration_minutes: 45,
                    level: 'Tieuhoc',
                    author: 'Trường Tiểu học ABC',
                    created_at: new Date().toISOString(),
                    status: 'available'
                }
            ];
            setQuizzes(sampleQuizzes);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDiscoveryQuizzes();
    }, [fetchDiscoveryQuizzes]);

    const handleTakeQuiz = (quizId) => {
        console.log(`🎯 Chuyển đến làm quiz: /quiz/take/${quizId}`);
        navigate(`/quiz/take/${quizId}`);
    };

    const handleViewDetails = (quizId) => {
        const quiz = quizzes.find(q => q.id === quizId);
        if (quiz) {
            alert(`
📋 Chi tiết đề thi:
-------------------
📖 Tiêu đề: ${quiz.title}
📚 Môn học: ${quiz.subject}
🎓 Trình độ: ${quiz.level === 'Tieuhoc' ? 'Tiểu học' : 
                 quiz.level === 'THCS' ? 'THCS' : 
                 quiz.level === 'THPT' ? 'THPT' : 'Đại học'}
📊 Số câu: ${quiz.questions} câu
⏱️ Thời lượng: ${quiz.duration_minutes || 60} phút
👨‍🏫 Tác giả: ${quiz.author || 'Hệ thống'}
📅 Ngày đăng: ${quiz.created_at 
    ? new Date(quiz.created_at).toLocaleDateString('vi-VN') 
    : 'Chưa xác định'}
            `);
        }
    };

    const filteredQuizzes = quizzes.filter(quiz => {
        // Lọc theo từ khóa tìm kiếm
        if (searchTerm.trim() !== '') {
            const term = searchTerm.toLowerCase();
            const titleMatch = quiz.title?.toLowerCase().includes(term);
            const subjectMatch = quiz.subject?.toLowerCase().includes(term);
            const authorMatch = quiz.author?.toLowerCase().includes(term);
            if (!titleMatch && !subjectMatch && !authorMatch) {
                return false;
            }
        }
        
        // Lọc theo trình độ
        if (filterLevel === 'All') return true;
        return quiz.level === filterLevel;
    });

    if (loading) {
        return (
            <DashboardLayout>
                <div className="discovery-container">
                    <div className="loading-message">
                        <div className="spinner"></div>
                        <p>Đang tải đề thi khám phá...</p>
                        <small>Vui lòng chờ trong giây lát</small>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="discovery-container">
                <div className="discovery-header">
                    <div className="header-top">
                        <h2 className="section-title">
                            🔍 Khám phá đề thi
                        </h2>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <button 
                                onClick={() => fetchDiscoveryQuizzes()} 
                                className="refresh-btn" 
                                title="Làm mời danh sách"
                            >
                                🔄
                            </button>
                        </div>
                    </div>
                    
                    <div className="quiz-stats-filter">
                        {/* Thanh tìm kiếm bên trái */}
                        <div className="search-box" style={{ flex: 1, maxWidth: '400px' }}>
                            <div className="search-container">
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm theo tên, môn học hoặc tác giả..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="search-input"
                                />
                                {searchTerm && (
                                    <button 
                                        className="clear-btn" 
                                        onClick={() => setSearchTerm('')}
                                        title="Xóa tìm kiếm"
                                    >
                                        ✕
                                    </button>
                                )}
                                <button className="search-btn" title="Tìm kiếm">
                                    🔍
                                </button>
                            </div>
                        </div>
                        
                        {/* Bộ lọc trình độ */}
                        <div className="filter-controls">
                            <select
                                value={filterLevel}
                                onChange={(e) => setFilterLevel(e.target.value)}
                                className="filter-select"
                                style={{ padding: '8px 16px', border: '1px solid #ddd', borderRadius: '6px' }}
                            >
                                <option value="All">🎓 Tất cả trình độ</option>
                                <option value="Tieuhoc">🏫 Tiểu học</option>
                                <option value="THCS">📚 THCS</option>
                                <option value="THPT">🎯 THPT</option>
                                <option value="Daihoc">🎓 Đại học</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Thống kê */}
                <div className="quiz-stats-filter" style={{ marginTop: '20px', padding: '16px 20px' }}>
                    <div className="stats-info">
                        <div className="quiz-count">
                            📊 {filteredQuizzes.length} đề thi {filterLevel !== 'All' ? `(${filterLevel})` : ''}
                        </div>
                        <div className="quiz-stats">
                            🔍 Tìm thấy {filteredQuizzes.length} đề thi {searchTerm ? `với từ khóa "${searchTerm}"` : ''}
                        </div>
                    </div>
                    <div className="filter-controls">
                        <span style={{ fontSize: '14px', color: '#666' }}>
                            🎯 Tổng cộng: {quizzes.length} đề thi công khai
                        </span>
                    </div>
                </div>

                {/* Grid các card đề thi */}
                {filteredQuizzes.length === 0 ? (
                    <div className="no-quizzes">
                        <div className="empty-state">
                            <h3>📚 {quizzes.length === 0 ? 'Chưa có đề thi công khai nào' : 'Không tìm thấy đề thi phù hợp'}</h3>
                            <p>
                                {quizzes.length === 0
                                    ? 'Hiện chưa có đề thi công khai nào để khám phá. Vui lòng quay lại sau!'
                                    : `Không có đề thi nào phù hợp với từ khóa "${searchTerm}" hoặc trình độ "${filterLevel === 'All' ? 'tất cả' : filterLevel}"`}
                            </p>
                            {searchTerm || filterLevel !== 'All' ? (
                                <button 
                                    onClick={() => { setSearchTerm(''); setFilterLevel('All'); }} 
                                    className="btn-primary"
                                >
                                    🔄 Xóa bộ lọc
                                </button>
                            ) : (
                                <button 
                                    onClick={() => navigate('/user/quiz-history')} 
                                    className="btn-primary"
                               
                                >
                                    📚 Xem bài thi đã làm
                                </button>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="quiz-grid">
                        {filteredQuizzes.map((quiz, index) => {
                            // Màu sắc theo trình độ (giống QuizDiscovery)
                            let levelColor = '#6c757d';
                            let levelBg = '#f8f9fa';
                            
                            if (quiz.level === 'Tieuhoc') {
                                levelColor = '#28a745';
                                levelBg = '#d4edda';
                            } else if (quiz.level === 'THCS') {
                                levelColor = '#007bff';
                                levelBg = '#cce5ff';
                            } else if (quiz.level === 'THPT') {
                                levelColor = '#dc3545';
                                levelBg = '#f8d7da';
                            } else if (quiz.level === 'Daihoc') {
                                levelColor = '#6f42c1';
                                levelBg = '#e2d9f3';
                            }
                            
                            return (
                                <div key={quiz.id} className="quiz-card available">
                                    <div className="card-header">
                                        <h3 className="card-title">{quiz.title}</h3>
                                        <div className="card-badges">
                                            <span 
                                                className="status-badge available" 
                                            
                                            >
                                                {quiz.level === 'Tieuhoc' ? '🏫 Tiểu học' :
                                                 quiz.level === 'THCS' ? '📚 THCS' :
                                                 quiz.level === 'THPT' ? '🎯 THPT' :
                                                 quiz.level === 'Daihoc' ? '🎓 Đại học' : '🎓 Đại học'}
                                            </span>
                                            <span className="type-badge taken">
                                                🔍 Khám phá
                                            </span>
                                        </div>
                                    </div>
                                    
                                    <div className="card-body">
                                        <div className="info-row">
                                            <span className="info-label">Môn học:</span>
                                            <span className="info-value">{quiz.subject}</span>
                                        </div>
                                        <div className="info-row">
                                            <span className="info-label">Tác giả:</span>
                                            <span className="info-value">{quiz.author || 'Hệ thống'}</span>
                                        </div>
                                        <div className="info-row">
                                            <span className="info-label">Số câu:</span>
                                            <span className="info-value">
                                                <strong style={{ color: '#28a745' }}>
                                                    {quiz.questions} câu
                                                </strong>
                                            </span>
                                        </div>
                                        <div className="info-row">
                                            <span className="info-label">Thời lượng:</span>
                                            <span className="info-value">{quiz.duration_minutes || 60} phút</span>
                                        </div>
                                        <div className="info-row">
                                            <span className="info-label">Ngày đăng:</span>
                                            <span className="info-value">
                                                {quiz.created_at ? new Date(quiz.created_at).toLocaleDateString('vi-VN') : 'Chưa xác định'}
                                            </span>
                                        </div>
                                    </div>

                                    {/* 2 NÚT CHỨC NĂNG: Làm bài và Xem chi tiết */}
                                    <div className="card-actions">
                                        <button 
                                            className="action-btn available"
                                            onClick={() => handleTakeQuiz(quiz.id)}
                                            title="Bắt đầu làm bài thi này"
                                            
                                        >
                                            🚀 LÀM BÀI NGAY
                                        </button>
                                        
                                        <button 
                                            className="action-btn details"
                                            onClick={() => handleViewDetails(quiz.id)}
                                            title="Xem chi tiết đề thi"

                                        >
                                            ℹ️ Chi tiết
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default DiscoveryPage;