import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/MyClass.css';
import { fetchMyClasses } from '../api';

const MyClassPage = () => {
    const [classes, setClasses] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const getClasses = async () => {
            try {
                setLoading(true);
                const response = await fetchMyClasses(); 

                if (response && response.success) {
                    setClasses(response.data || []);
                } else {
                    console.warn("Dữ liệu không đúng định dạng:", response);
                    setClasses([]);
                }
            } catch (error) {
                console.error('❌ Lỗi tải lớp học:', error);
            } finally {
                setLoading(false);
            }
        };

        getClasses();
    }, []);

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Đang tải lớp học của bạn...</p>
            </div>
        );
    }

    return (
        <div className="my-class-container">
            <div className="student-class-header">
                <div className="header-left">
                    <h1>🎯 Lớp của tôi</h1>
                    <p className="subtitle">
                        Bạn đang tham gia {classes.length} lớp học
                    </p>
                </div>
            </div>

            {classes.length === 0 ? (
                <div className="empty-classes">
                    <div className="empty-icon">📭</div>
                    <h3>Bạn chưa tham gia lớp nào</h3>
                    <p>Liên hệ giảng viên để được thêm vào lớp học.</p>
                </div>
            ) : (
                <div className="class-grid">
                    {classes.map(cls => (
                        <div className="student-class-card" key={cls.class_id}>
                            <div
                                className="class-card-header"
                                style={{
                                    background: 'linear-gradient(135deg,#4c6ef5)'
                                }}
                            >
                                <div className="class-header-info">
                                    <h3>{cls.class_name}</h3>
                                    <p className="class-id">Mã lớp: {cls.class_id}</p>
                                </div>
                            </div>

                            <div className="class-description">
                                <p>{cls.description || 'Không có mô tả lớp học'}</p>
                            </div>

                            <div className="class-stats-row">
                                <div className="stat-item">
                                    👤 Vai trò:{' '}
                                    <b>
                                        {cls.role === 'student'
                                            ? 'Học sinh'
                                            : cls.role === 'teacher'
                                            ? 'Giảng viên'
                                            : cls.role}
                                    </b>
                                </div>
                                <div className="stat-item">
                                    📅 Tham gia:{' '}
                                    {new Date(cls.added_at).toLocaleDateString('vi-VN')}
                                </div>
                            </div>

                            {/* 🔥 NÚT XEM BÀI TẬP / ĐỀ THI */}
                            <div style={{ marginTop: '12px', textAlign: 'center' }}>
                                <button
                                    className="view-assignment-btn"
                                    onClick={() =>
                                        navigate(`/classes/${cls.class_id}/assignments`)
                                    }
                                >
                                    📚 Xem bài tập & đề thi
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default MyClassPage;
