// frontend/src/components/DiscoveryPage.js (HIỂN THỊ ĐÚNG DỮ LIỆU DB)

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
            const response = await api.get('/discovery/list'); 
            console.log("📦 Dữ liệu NHẬN ĐƯỢC từ DB:", response.data);
            
            if (response.data && response.data.success) {
                setQuizzes(response.data.data || []);
                console.log(`✅ Đã tải ${response.data.data.length} đề thi từ database`);
            } else {
                console.log("❌ API trả về không thành công");
                setQuizzes([]);
            }
        } catch (error) {
            console.error("Lỗi khi tải đề thi khám phá:", error);
            setQuizzes([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDiscoveryQuizzes();
    }, [fetchDiscoveryQuizzes]);

    const handleTakeQuiz = (quizId) => {
        navigate(`/quiz/take/${quizId}`);
    };

    const filteredQuizzes = quizzes.filter(quiz => {
        const matchesSearch = quiz.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            quiz.subject?.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesLevel = filterLevel === 'All' || quiz.level === filterLevel;
        
        return matchesSearch && matchesLevel;
    });

    if (loading) {
        return (
            <DashboardLayout>
                <div className="loading-message">Đang tải đề thi khám phá từ database...</div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="discovery-container">
                <h2 className="section-title">Khám phá đề thi</h2>

                {/* Thanh tìm kiếm */}
                <div className="search-section">
                    <div className="search-box">
                        <input
                            type="text"
                            placeholder="Tìm kiếm đề thi..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="search-input"
                        />
                    </div>
                </div>

                {/* Thông báo số lượng đề thi thực tế */}
                <div className="database-info">
                    <p>📊 Hiển thị <strong>{filteredQuizzes.length}</strong> đề thi từ cơ sở dữ liệu</p>
                </div>

                {/* Grid các card đề thi - HIỂN THỊ DỮ LIỆU THỰC TẾ TỪ DB */}
                {filteredQuizzes.length === 0 ? (
                    <div className="no-quizzes">
                        <p>{quizzes.length === 0 ? 'Chưa có đề thi công khai nào trong database.' : 'Không tìm thấy đề thi phù hợp.'}</p>
                    </div>
                ) : (
                    <div className="quiz-grid">
                        {filteredQuizzes.map(quiz => (
                            <div key={quiz.id} className="quiz-card discovery-card">
                                <div className="card-header">
                                    {/* HIỂN THỊ DỮ LIỆU THỰC TẾ TỪ DB */}
                                    <h3 className="card-title">{quiz.title}</h3>
                                    <span className={`level-badge ${quiz.level ? quiz.level.toLowerCase() : 'daihoc'}`}>
                                        {quiz.level === 'Tieuhoc' ? 'Tiểu học' :
                                         quiz.level === 'THCS' ? 'THCS' :
                                         quiz.level === 'THPT' ? 'THPT' :
                                         quiz.level === 'Daihoc' ? 'Đại học' : 'Đại học'}
                                    </span>
                                </div>
                                
                                <div className="card-body">
                                    <div className="info-section">
                                        <div className="info-item">
                                            <span className="info-label">Tác giả:</span>
                                            {/* HIỂN THỊ DỮ LIỆU THỰC TẾ TỪ DB */}
                                            <span className="info-value">{quiz.author || 'Ẩn danh'}</span>
                                        </div>
                                        <div className="info-item">
                                            <span className="info-label">Môn học:</span>
                                            {/* HIỂN THỊ DỮ LIỆU THỰC TẾ TỪ DB */}
                                            <span className="info-value">{quiz.subject || 'Tổng hợp'}</span>
                                        </div>
                                        <div className="info-item">
                                            <span className="info-label">Số câu:</span>
                                            {/* HIỂN THỊ DỮ LIỆU THỰC TẾ TỪ DB */}
                                            <span className="info-value">{quiz.questions || 0}</span>
                                        </div>
                                    </div>

                                    {/* Khối thời lượng nổi bật - HIỂN THỊ DỮ LIỆU THỰC TẾ TỪ DB */}
                                    <div className="time-info">
                                        <div className="time-label">Thời lượng làm bài</div>
                                        <div className="time-value">
                                            {quiz.duration || 60}
                                            <span className="time-unit">phút</span>
                                        </div>
                                    </div>

                                    <div className="info-section">
                                        <div className="info-item">
                                            <span className="info-label">Ngày đăng:</span>
                                            {/* HIỂN THỊ DỮ LIỆU THỰC TẾ TỪ DB */}
                                            <span className="info-value">
                                                {quiz.created_at ? new Date(quiz.created_at).toLocaleDateString('vi-VN') : 'Chưa cập nhật'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="card-divider"></div>

                                <div className="card-actions">
                                    <button 
                                        className="action-btn take-btn"
                                        onClick={() => handleTakeQuiz(quiz.id)}
                                    >
                                        LÀM BÀI NGAY
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Bộ lọc trình độ */}
                <div className="filter-section">
                    <div className="filter-label">Lọc theo trình độ</div>
                    <div className="filter-options">
                        <button 
                            className={`filter-option ${filterLevel === 'All' ? 'active' : ''}`}
                            onClick={() => setFilterLevel('All')}
                        >
                            Tất cả
                        </button>
                        <button 
                            className={`filter-option ${filterLevel === 'Tieuhoc' ? 'active' : ''}`}
                            onClick={() => setFilterLevel('Tieuhoc')}
                        >
                            Tiểu học
                        </button>
                        <button 
                            className={`filter-option ${filterLevel === 'THCS' ? 'active' : ''}`}
                            onClick={() => setFilterLevel('THCS')}
                        >
                            THCS
                        </button>
                        <button 
                            className={`filter-option ${filterLevel === 'THPT' ? 'active' : ''}`}
                            onClick={() => setFilterLevel('THPT')}
                        >
                            THPT
                        </button>
                        <button 
                            className={`filter-option ${filterLevel === 'Daihoc' ? 'active' : ''}`}
                            onClick={() => setFilterLevel('Daihoc')}
                        >
                            Đại học
                        </button>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default DiscoveryPage;