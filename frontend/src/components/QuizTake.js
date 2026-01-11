// frontend/src/components/QuizTake.js

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import '../styles/QuizTake.css';
import logo from '../images/talenthub-logo.png';
import avatar from '../images/talenthub-logo.png'; 
import SubmissionSuccessModal from './SubmissionSuccessModal';
import QuizProctorNotice from './QuizProctorNotice';
import useProctoring from '../hooks/useProctoring'; 
import MainHeader from './MainHeader';
import MainSidebar from './MainSidebar';


// Menu tĩnh định nghĩa bên ngoài để tránh khởi tạo lại mỗi lần render
const basicSidebarItems = [
    { name: 'Dashboard', icon: '🏠', path: '/user/library' },
    { name: 'Thoát khỏi bài thi', icon: '❌', path: '/user/discover', separate: true }
];

const QuizTake = () => {
    const { quizId } = useParams();
    const navigate = useNavigate();
    
    // Khai báo Ref cho Webcam 
    const videoRef = useRef(null); 

    // --- KHAI BÁO STATE ---
    const [quizData, setQuizData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [answers, setAnswers] = useState({});
    const [timeLeft, setTimeLeft] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [submissionResult, setSubmissionResult] = useState(null);
    const [proctoringEnabled, setProctoringEnabled] = useState(false);
    const [submissionId, setSubmissionId] = useState(null);
    
    // State cho Proctoring (Giám sát thi)
    const [acceptedProctoring, setAcceptedProctoring] = useState(false);

    // ===== PASSWORD STATE =====
const [passwordInput, setPasswordInput] = useState('');
const [passwordError, setPasswordError] = useState('');
const [passwordVerified, setPasswordVerified] = useState(false);



    // --- HÀM XỬ LÝ NỘP BÀI ---
    const handleSubmitQuiz = useCallback(async (isTimeout = false) => {
        if (isSubmitting || !quizData) return;

        if (!isTimeout && !window.confirm("Bạn có chắc chắn muốn nộp bài thi?")) {
    return;
}

// 🔴 TẮT GIÁM SÁT NGAY KHI ẤN NỘP BÀI
setAcceptedProctoring(false);

setIsSubmitting(true);
        
        try {
            const totalDurationSeconds = (quizData.duration_minutes || 60) * 60;
            const timeTaken = timeLeft !== null ? totalDurationSeconds - timeLeft : 0;
            
            console.log(`📤 Đang nộp bài thi...`, {
                quizId,
                answers,
                time_taken: timeTaken
            });
// 🔴 ĐẢM BẢO LUÔN CÓ submissionId (kể cả bài KHÔNG giám sát)
let finalSubmissionId = submissionId;

if (!finalSubmissionId) {
    const startRes = await api.post('/submissions/start', { quizId });
    finalSubmissionId = startRes.data.submissionId;
    setSubmissionId(finalSubmissionId);
}

const response = await api.post(`/submissions/${quizId}/submit`, { 
    submissionId: finalSubmissionId,  
    answers: answers,
    time_taken: timeTaken
});

            if (response.data.success) {
                setSubmissionResult(response.data);
                setShowSuccessModal(true);
                setTimeLeft(null); 
            } else {
                throw new Error(response.data.message || 'Nộp bài thất bại');
            }
            
        } catch (error) {
            console.error("❌ Lỗi khi nộp bài:", error);
            alert("Nộp bài thất bại. Vui lòng thử lại.");
        } finally {
            setIsSubmitting(false);
        }

    }, [answers, quizId, isSubmitting, quizData, timeLeft]);
    
    // --- LOGIC TẢI DỮ LIỆU ---
    const fetchQuizDetails = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            console.log(`🔄 Đang tải bài thi ID: ${quizId}`);
            const response = await api.get(`/quizzes/${quizId}`);
            
            if (response.data.success && response.data.data) {
                const fetchedData = response.data.data;
                setQuizData(fetchedData);
                
                // 💡 DEBUG: Ghi log giá trị is_proctored (Quan trọng!)
                console.log(`[DEBUG_QUIZTAKE] is_proctored value received: ${fetchedData.is_proctored}`); 
                
                const duration = fetchedData.duration_minutes || 60;
                setTimeLeft(duration * 60); 
                
                console.log(`✅ Đã tải bài thi: ${fetchedData.title}`);
            } else {
                throw new Error('Dữ liệu bài thi không hợp lệ');
            }

        } catch (error) {
            console.error("❌ Lỗi khi tải chi tiết bài thi:", error);
            setError("Không thể tải bài thi. Vui lòng thử lại.");
            setQuizData(null);
        } finally {
            setLoading(false);
        }
    }, [quizId]);

    // --- HOOKS ---
    
    // Gọi useProctoring và nhận hàm khởi động phiên giám sát
    useProctoring({
    enabled: quizData?.is_proctored === 1 && acceptedProctoring,
    quizId,
    videoRef,
    timeLeft,
    onForceSubmit: () => handleSubmitQuiz(true)
});

    // Effect tải dữ liệu
    useEffect(() => {
        fetchQuizDetails();
    }, [fetchQuizDetails]);

    // Effect đếm ngược thời gian
    useEffect(() => {
        if (timeLeft === 0 && !isSubmitting) {
            console.log("⏰ Hết giờ! Tự động nộp bài...");
            handleSubmitQuiz(true); 
            return;
        }

        if (timeLeft === null || timeLeft <= 0 || isSubmitting) return;

        const intervalId = setInterval(() => {
            setTimeLeft(prevTime => prevTime - 1);
        }, 1000);

        return () => clearInterval(intervalId);
    }, [timeLeft, isSubmitting, handleSubmitQuiz]);

    // --- HÀM XỬ LÝ CHẤP NHẬN GIÁM SÁT MỚI ---
const handleAcceptProctoring = async () => {
    try {
        const res = await api.post('/submissions/start', { quizId });

        setSubmissionId(res.data.submissionId);

        // 🔥 QUAN TRỌNG
        setAcceptedProctoring(true);
        setProctoringEnabled(true);

    } catch (err) {
        alert('Không thể bắt đầu bài thi');
    }
};

    
    // --- CÁC HÀM TIỆN ÍCH KHÁC (giữ nguyên) ---
    const handleAnswerChange = (questionId, selectedOptionId) => {
        setAnswers(prevAnswers => ({
            ...prevAnswers,
            [questionId]: selectedOptionId,
        }));
    };

    const handleViewResults = () => {
        setShowSuccessModal(false);
        if (submissionResult && submissionResult.submissionId) {
            navigate(`/user/results/${submissionResult.submissionId}`);
        } else {
            navigate('/user/results'); 
        }
    };

    const handleCloseModal = () => {
        setShowSuccessModal(false);
        navigate('/user/discover');
    };

    const formatTime = (totalSeconds) => {
        if (totalSeconds === null) return '--:--';
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        
        const pad = (num) => String(num).padStart(2, '0');
        
        return `${hours > 0 ? pad(hours) + ':' : ''}${pad(minutes)}:${pad(seconds)}`;
    };

    const handleCheckPassword = () => {
    if (passwordInput === quizData.access_password) {
        setPasswordVerified(true);
        setPasswordError('');
    } else {
        setPasswordError('❌ Mật khẩu không đúng');
    }
};
// 🔐 CHƯA NHẬP MẬT KHẨU → KHÔNG CHO VÀO BÀI
if (quizData?.access_password && !passwordVerified) {
    return (
        <div className="password-overlay">
            <div className="password-box">
                <h2>🔐 Bài thi có mật khẩu</h2>
                <p className="password-desc">
                    Vui lòng nhập mật khẩu để bắt đầu làm bài
                </p>

                <input
                    type="password"
                    placeholder="Nhập mật khẩu bài thi"
                    value={passwordInput}
                    onChange={e => setPasswordInput(e.target.value)}
                />

                {passwordError && (
                    <p className="password-error">{passwordError}</p>
                )}

                <div className="password-actions">
                    <button className="btn-submit" onClick={handleCheckPassword}>
                        Xác nhận
                    </button>

                    <button
                        className="btn-cancel"
                        onClick={() => navigate('/user/discover')}
                    >
                        Quay lại
                    </button>
                </div>
            </div>
        </div>
    );
}


    // --- RENDER TRẠNG THÁI ---
    if (loading) {
        return (
            <div className="loading-state">
                <p>🔄 Đang tải chi tiết bài thi...</p>
            </div>
        );
    }

    if (error || !quizData) {
        return (
            <div className="error-state">
                <p>❌ {error || "Không tìm thấy bài thi hoặc lỗi tải dữ liệu."}</p>
                <button onClick={() => navigate('/user/discover')} className="btn-submit" style={{marginTop: '20px'}}>
                    Quay lại Trang Khám phá
                </button>
            </div>
        );
    }

    // 💡 DEBUG: Ghi log điều kiện render thông báo (Rất Quan trọng!)
    console.log(`[DEBUG_QUIZTAKE] Condition Check: is_proctored=${quizData?.is_proctored}, acceptedProctoring=${acceptedProctoring}`);


    // Màn hình chờ chấp nhận Giám sát (Proctoring)
   if (quizData?.is_proctored && !acceptedProctoring && !showSuccessModal) {
    return (
        <QuizProctorNotice
            quiz={quizData}
            onAccept={handleAcceptProctoring} 
            onCancel={() => navigate('/user/discover')}
        />
    );
}


    const questions = quizData.questions || [];

    // --- RENDER GIAO DIỆN BÀI THI ---
    return (
        <div className="eduquiz-dashboard quiz-take-mode">
            
            {/* 🟢 WEBCAM OVERLAY */}
         {quizData?.is_proctored === 1 && acceptedProctoring && (
    <div className="proctor-camera-container">
        <video
    ref={videoRef}
    autoPlay
    muted
    playsInline
    className="proctor-video-hidden"
/>
        <span className="rec-text">REC</span>
    </div>
)}

            {/* HEADER */}
            <header className="main-header">
                <div className="header-branding">
                    <img src={logo} alt="EduQuiz Logo" className="header-logo" />
                    <span className="user-name-display">{quizData.title}</span>
                </div>
                <div className="header-timer">
                    ⏳ Thời gian còn lại: 
                    <span 
                        className={`timer-value ${timeLeft !== null && timeLeft <= 300 ? 'warning' : ''}`}
                    >
                        {formatTime(timeLeft)}
                    </span>
                </div>
                <div className="header-actions">
                    <button 
                        className="btn-submit"
                        onClick={() => handleSubmitQuiz()}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? 'Đang nộp...' : 'Nộp bài'}
                    </button>
                    <img src={avatar} alt="User Avatar" className="header-avatar" />
                </div>
            </header>

            <div className="main-content-area quiz-take-layout">
                
                {/* SIDEBAR (Danh sách câu hỏi) */}
                <nav className="quiz-question-navigation">
                    <h3 className="nav-title">Danh mục câu hỏi</h3>
                    <div className="question-grid">
                        {questions.map((question, index) => (
                            <a
                                key={question.id}
                                href={`#q-${question.id}`} 
                                className={`question-nav-item ${answers[question.id] ? 'answered' : ''}`}
                            >
                                {index + 1}
                            </a>
                        ))}
                    </div>

                    <div className="nav-actions">
                        {basicSidebarItems.map((item, index) => (
                            <button 
                                key={index} 
                                className={`sidebar-item ${item.separate ? 'separated-group' : ''}`}
                                onClick={() => {
                                    if (window.confirm("Bạn có chắc muốn thoát bài thi? Các câu trả lời chưa nộp có thể bị mất.")) {
                                        navigate(item.path);
                                    }
                                }}
                                style={{ 
                                    background: 'none', 
                                    border: 'none', 
                                    textAlign: 'left',
                                    width: '100%',
                                    cursor: 'pointer'
                                }}
                            >
                                <span style={{ marginRight: '10px' }}>{item.icon}</span>
                                <span className="sidebar-item-text">{item.name}</span>
                            </button>
                        ))}
                    </div>
                </nav>

                {/* MAIN CONTENT (Phần thi) */}
                <main className="quiz-main-section">
                    <h2 className="quiz-title-section">
                        {quizData.title} - Thời lượng: {quizData.duration_minutes || 60} phút
                    </h2>
                    
                    {questions.length > 0 ? (
                        <div className="question-list">
                            {questions.map((question, index) => (
                                <div key={question.id} id={`q-${question.id}`} className="question-card">
                                    <p className="question-number">Câu hỏi {index + 1}:</p>
                                    <div className="question-text">
                                        <p>{question.content || question.question_text}</p>
                                    </div>
                                    <div className="options-list">
                                        {(question.options || []).map((option, opIndex) => (
                                            <div key={option.id || opIndex} className="option-item">
                                                <input 
                                                    type="radio"
                                                    id={`q${question.id}-op${option.id || opIndex}`}
                                                    name={`question-${question.id}`}
                                                    value={option.id}
                                                    checked={answers[question.id] === option.id}
                                                    onChange={() => handleAnswerChange(question.id, option.id)}
                                                    disabled={isSubmitting}
                                                />
                                                <label htmlFor={`q${question.id}-op${option.id || opIndex}`}>
                                                    {option.content || option.option_text}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="error-state">
                            <p>📝 Không có câu hỏi nào trong bài thi này.</p>
                            <button onClick={() => navigate('/user/discover')} className="btn-submit">
                                Quay lại Trang Khám phá
                            </button>
                        </div>
                    )}

                    <div className="quiz-footer-actions">
                        <button 
                            className="btn-submit final"
                            onClick={() => handleSubmitQuiz()}
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? 'Đang xử lý nộp bài...' : 'HOÀN THÀNH VÀ NỘP BÀI'}
                        </button>
                        <p style={{ marginTop: '10px', fontSize: '14px', color: '#666' }}>
                            Đã trả lời: **{Object.keys(answers).length}/{questions.length}** câu
                        </p>
                    </div>
                </main>
            </div>

            {/* Modal thông báo nộp bài thành công (chỉ gọi 1 lần) */}
            <SubmissionSuccessModal
                isOpen={showSuccessModal}
                onClose={handleCloseModal}
                result={submissionResult}
                onViewResults={handleViewResults}
            />
        </div>
    );
};

export default QuizTake;