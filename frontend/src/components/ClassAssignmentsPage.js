import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import '../styles/ClassAssignmentsPage.css';
import MainHeader from '../components/MainHeader';
import MainSidebar from '../components/MainSidebar';
import { fetchUserAssignmentsStatus } from '../api'; 

const ClassAssignmentsPage = () => {
    const { classId } = useParams();
    const navigate = useNavigate();
    const [assignments, setAssignments] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // --- THÊM THANH TÌM KIẾM ---
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        const loadAssignments = async () => {
            setLoading(true);
            try {
                const user = JSON.parse(localStorage.getItem('user')); 
                const userId = user ? user.id : null;

                const res = await fetchUserAssignmentsStatus(classId, userId);
                if (res && res.success) {
                    setAssignments(res.data);
                }
            } catch (err) {
                console.error("Lỗi khi tải dữ liệu:", err);
            } finally {
                setLoading(false);
            }
        };

        if (classId) {
            loadAssignments();
        }
    }, [classId]);

    // Logic lọc danh sách theo từ khóa tìm kiếm
    const filteredAssignments = assignments.filter(item =>
        item.title.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const formatTime = (seconds) => {
        if (!seconds) return "0s";
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return mins > 0 ? `${mins} phút ${secs} giây` : `${secs} giây`;
    };

    return (
        <div className="layout-content">
            <MainHeader />
            <div className="layout-container">
                <MainSidebar />
                <div className="page-content">
                    {loading ? (
                        <div className="ca-loading"><p>Đang tải...</p></div>
                    ) : (
                        <div className="ca-container">
                            <header className="ca-header-section" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                                <h1>📚 Bài tập & Đề thi</h1>
                                
                                {/* GIAO DIỆN THANH TÌM KIẾM */}
                                <div className="ca-search-box">
                                    <input 
                                        type="text" 
                                        placeholder="Tìm tên bài tập..." 
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        style={{padding: '8px', borderRadius: '4px', border: '1px solid #ccc', width: '250px'}}
                                    />
                                </div>
                            </header>

                            {filteredAssignments.length === 0 ? (
                                <div className="ca-empty"><p>Không tìm thấy bài tập nào.</p></div>
                            ) : (
                                <div className="ca-grid">
                                    {filteredAssignments.map(item => (
                                        <div className="ca-card" key={item.id}>
                                            <div className="ca-card-badge-row">
                                                <span className={`ca-type-tag ${item.type}`}>
                                                    {item.type === 'exam' ? '🎯 Đề thi' : '📖 Bài tập'}
                                                </span>
                                                <span className={`status-badge ${item.is_completed ? 'completed' : 'pending'}`}>
                                                    {item.is_completed ? '✅ Đã hoàn thành' : '⏳ Chưa làm'}
                                                </span>
                                            </div>

                                            <h3 className="ca-title">{item.title}</h3>

                                            <div className="ca-info-list">
                                                <div className="ca-info-item">
                                                    <span>⏱️ Thời lượng: <strong>{item.duration_minutes} phút</strong></span>
                                                </div>
                                                {item.is_completed && (
                                                    <>
                                                        <div className="ca-info-item">
                                                            <span>⌛ Đã làm: <strong>{formatTime(item.time_taken)}</strong></span>
                                                        </div>
                                                        <div className="ca-info-item" style={{color: 'green', fontWeight: 'bold'}}>
                                                            <span>🏆 Điểm: {item.user_score}</span>
                                                        </div>
                                                    </>
                                                )}
                                            </div>

                                            <button
                                                className={`ca-action-btn ${item.status}`}
                                                disabled={item.status !== 'published' && !item.is_completed}
                                                onClick={() => {
                                                    if (item.is_completed) {
                                                        // Chuyển về trang kết quả (cần submissionId từ database)
                                                        navigate(`/quiz/results/${item.submission_id}`);
                                                    } else {
                                                        // Chuyển về trang làm bài
                                                        navigate(`/quiz/take/${item.id}`);
                                                    }
                                                }} 
                                            >
                                                {item.is_completed ? 'Xem lại kết quả' : (item.status === 'published' ? 'Bắt đầu làm bài' : 'Đã kết thúc')}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ClassAssignmentsPage;