import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { createQuiz } from '../api';
import '../pages/styles/CreateQuiz.css';
import '../pages/styles/QuizList.teacher.css';
import logo from '../assets/image/E.png';
import defaultAvatar from '../assets/image/avata.avif';
import GuideModal from '../components/GuideModal';
import { parseQuizText } from '../utils/quizParser';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { FaCheckCircle, FaTimesCircle } from 'react-icons/fa';

// HÀM LẤY TÊN NGƯỜI DÙNG TỪ LOCAL STORAGE
const getFullName = () => {
    const userString = localStorage.getItem('user');
    if (userString) {
        try {
            const user = JSON.parse(userString);
            return user.full_name || 'Người dùng'; 
        } catch (e) {
            console.error("Lỗi khi parse user từ localStorage:", e);
            return 'Người dùng';
        }
    }
    return 'Người dùng'; 
};

const sidebarItems = [
    { name: 'Cá nhân', icon: '👤' },
    { name: 'Khám phá đề thi', icon: '🔍' },
    { name: 'Quản lý', icon: '⚙️', subItems: [
        { name: 'Đề thi', icon: '📄', active: true },
        { name: 'Cài đặt', icon: '🔧' },
    ]},
];

const CreateQuizText = () => {
    const navigate = useNavigate();
    const [isGuideOpen, setIsGuideOpen] = useState(false);
    const [user, setUser] = useState({ fullName: getFullName(), avatar: defaultAvatar }); 

    const [title, setTitle] = useState('');
    const [visibility, setVisibility] = useState('public');
    const [level, setLevel] = useState('');
    const [status, setStatus] = useState('published'); // Mặc định là published
    const [duration, setDuration] = useState(60); // Mặc định 60 phút
    const [rawText, setRawText] = useState('');
    
    const [previewQuestions, setPreviewQuestions] = useState([]);
    const [currentPreviewPage, setCurrentPreviewPage] = useState(1);
    const [purpose, setPurpose] = useState('homework'); 
    const [otherPurpose, setOtherPurpose] = useState('');

    // LẤY THÔNG TIN USER TỪ API
    useEffect(() => {
        const fetchUserInfo = async () => {
            try {
                const res = await api.get('/me'); 
                
                if (res.data && res.data.success && res.data.user) {
                    const fetchedUser = res.data.user;
                    setUser(prev => ({
                        fullName: fetchedUser.full_name || prev.fullName, 
                        avatar: fetchedUser.avatar_url || defaultAvatar 
                    }));
                }
            } catch (error) { 
                console.error("Lỗi khi tải thông tin user:", error); 
            }
        };
        fetchUserInfo();
    }, []); 

    // Cập nhật danh sách câu hỏi khi rawText thay đổi
    useEffect(() => {
        const questions = parseQuizText(rawText);
        setPreviewQuestions(questions);
        if (questions.length > 0 && currentPreviewPage > questions.length) {
             setCurrentPreviewPage(questions.length); 
        } else if (questions.length === 0) {
             setCurrentPreviewPage(1);
        }
    }, [rawText, currentPreviewPage]);

    const handleCreateQuiz = async () => {
        if (!title.trim()) { toast.error("Vui lòng nhập tên đề thi!"); return; }
        if (!level) { toast.error("Vui lòng chọn trình độ!"); return; }
        if (previewQuestions.length === 0) { toast.error("Vui lòng soạn ít nhất 1 câu hỏi đúng cấu trúc!"); return; }
        if (duration < 1) { toast.error("Thời lượng phải lớn hơn 0 phút!"); return; }

        try {
            const payload = {
                title, 
                level, 
                visibility, 
                status, // Thêm trạng thái
                duration_minutes: duration, // Thêm thời lượng
                questions: previewQuestions
            };
            
            console.log("Payload gửi đi:", payload); 

            const res = await createQuiz(payload);
            if (res && res.success) {
                toast.success("Tạo đề thi thành công!");
                setTimeout(() => navigate('/teacher/quiz-list'), 1500);
            } else {
                toast.error(res.message || "Tạo đề thất bại!");
            }
        } catch (error) {
            console.error(error);
            toast.error("Lỗi server, vui lòng thử lại!");
        }
    };

    // Lấy câu hỏi hiện tại đang xem
    const currentQuestion = previewQuestions[currentPreviewPage - 1];

    return (
        <div className="eduquiz-dashboard">
            <ToastContainer position="top-right" autoClose={2000} />
            
            <header className="main-header">
                <div className="header-branding">
                    <img src={logo} alt="EduQuiz Logo" className="header-logo" />
                    <span className="user-name-display">{user.fullName}</span>
                </div>
                <div className="header-search-box">
                    <input type="text" placeholder="Tìm kiếm đề thi" />
                    <button className="search-icon-btn">🔍</button>
                </div>
                <div className="header-actions">
                    <button className="btn-error">Báo lỗi</button>
                    <button className="btn-create">+ Tạo đề thi</button>
                    <img 
                        src={user.avatar} 
                        alt="User Avatar" 
                        className="header-avatar"
                        onError={(e) => { e.target.onerror = null; e.target.src = defaultAvatar; }}
                    />
                </div>
            </header>

            <div className="main-content-area">
                <nav className="main-sidebar">
                    {sidebarItems.map((item, index) => (
                        <div key={index} className="sidebar-item-group">
                            <div className={`sidebar-item ${item.subItems ? 'parent' : ''}`}>
                                {item.icon} {item.name}
                            </div>
                            {item.subItems && (
                                <div className="submenu">
                                    {item.subItems.map((sub, subIndex) => (
                                        <div key={subIndex} className={`sidebar-subitem ${sub.active ? 'active' : ''}`}>
                                            {sub.icon} {sub.name}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </nav>

                <main className="create-quiz-main">
                    <div className="create-quiz-header">
                        <h2>Tạo đề thi nhanh</h2>
                        <div className="action-buttons">
                            <button className="btn-back" onClick={() => navigate(-1)}>Trở về</button>
                            <button className="btn-submit" onClick={handleCreateQuiz}>Tạo đề</button>
                        </div>
                    </div>

                    <div className="create-quiz-body">
                        
                        <div className="left-form-panel">
                            <div className="form-group">
                                <label>Tên đề thi <span className="required">*</span></label>
                                <input 
                                    type="text" 
                                    placeholder="Nhập tên đề thi" 
                                    className="input-text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                />
                            </div>

                            <div className="form-group">
                                <label>Chế độ chia sẻ <span className="required">*</span></label>
                                <select 
                                    className="input-select"
                                    value={visibility}
                                    onChange={(e) => setVisibility(e.target.value)}
                                >
                                    <option value="public">Công khai</option>
                                    <option value="private">Riêng tư</option>
                                </select>
                                <small className="hint">Mọi người có thể tìm kiếm đề thi của bạn trên hệ thống</small>
                            </div>

                            <div className="form-group">
                                <label>Trình độ <span className="required">*</span></label>
                                <select 
                                    className="input-select"
                                    value={level}
                                    onChange={(e) => setLevel(e.target.value)}
                                >
                                    <option value="">Chọn trình độ</option>
                                    <option value="Tieuhoc">Tiểu học</option>
                                    <option value="THCS">THCS</option>
                                    <option value="THPT">THPT</option>
                                    <option value="Daihoc">Đại học</option>
                                </select>
                            </div>

                            {/* --- 3. CẬP NHẬT GIAO DIỆN CHỌN MỤC ĐÍCH --- */}
                            <div className="form-group">
                                <label>Mục đích tạo đề <span className="required">*</span></label>
                                <select
                                    className="input-select"
                                    value={purpose}
                                    onChange={(e) => {
                                        setPurpose(e.target.value);
                                        if (e.target.value !== 'other') setOtherPurpose(''); // Reset input nếu không chọn Khác
                                    }}
                                >
                                    <option value="homework">Bài tập </option>
                                    <option value="test_15">Bài kiểm tra</option>

                                    {/* Tách ra thành các nhóm riêng biệt để hiển thị rõ ràng */}
                                    <optgroup label="--- Học kỳ 1 ---">
                                        <option value="midterm_1">Thi giữa kỳ 1</option>
                                        <option value="final_1">Thi cuối kỳ 1</option>
                                    </optgroup>

                                    <optgroup label="--- Học kỳ 2 ---">
                                        <option value="midterm_2">Thi giữa kỳ 2</option>
                                        <option value="final_2">Thi cuối kỳ 2</option>
                                    </optgroup>
                                    <option value="other">Khác </option>
                                </select>

                                {/* Ô NHẬP LIỆU KHI CHỌN "KHÁC" */}
                                {purpose === 'other' && (
                                    <input
                                        type="text"
                                        className="input-text mt-2"
                                        placeholder="Nhập mục đích của bạn..."
                                        value={otherPurpose}
                                        onChange={(e) => setOtherPurpose(e.target.value)}
                                        style={{ marginTop: '10px', borderColor: '#3b82f6' }}
                                    />
                                )}
                            </div>

                            {/* THÊM TRƯỜNG TRẠNG THÁI */}
                            <div className="form-group">
                                <label>Trạng thái <span className="required">*</span></label>
                                <select 
                                    className="input-select"
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value)}
                                >
                                    <option value="published">Đã xuất bản</option>
                                    <option value="draft">Bản nháp</option>
                                </select>
                                <small className="hint">Đề thi xuất bản sẽ hiển thị công khai, bản nháp chỉ mình bạn thấy</small>
                            </div>

                            {/* THÊM TRƯỜNG THỜI LƯỢNG */}
                            <div className="form-group">
                                <label>Thời lượng làm bài (phút) <span className="required">*</span></label>
                                <input 
                                    type="number" 
                                    placeholder="Nhập thời lượng làm bài" 
                                    className="input-text"
                                    value={duration}
                                    onChange={(e) => setDuration(parseInt(e.target.value) || 0)}
                                    min="1"
                                    max="300"
                                />
                                <small className="hint">Thời gian tối đa để hoàn thành đề thi (1-300 phút)</small>
                            </div>

                            <button 
                                type="button" 
                                className="btn-guide" 
                                onClick={() => setIsGuideOpen(true)}
                            >
                                💡 Xem hướng dẫn
                            </button>

                            <div className="form-group mt-3">
                                <label>Soạn câu hỏi</label>
                                <textarea 
                                    className="input-textarea" 
                                    placeholder="Nhập câu hỏi... (Ví dụ: 'Phần 1...)"
                                    value={rawText}
                                    onChange={(e) => setRawText(e.target.value)}
                                    style={{ fontFamily: 'monospace' }}
                                ></textarea>
                            </div>
                        </div>

                        {/* CỘT PHẢI: Xem trước (PREVIEW) */}
                        <div className="right-preview-panel">
                            <h3>Xem trước</h3>
                            
                            <div className="preview-box">
                                {previewQuestions.length === 0 ? (
                                    <div className="empty-state-preview">
                                        <p>Vui lòng soạn câu hỏi theo hướng dẫn!</p>
                                    </div>
                                ) : (
                                    <div className="preview-content">
                                       
                                        <p className="preview-label">Danh sách câu hỏi</p>

                                        {/* Danh sách số câu hỏi (Pagination) */}
                                        <div className="pagination-container">
                                            {previewQuestions.map((_, idx) => (
                                                <button 
                                                    key={idx}
                                                    className={`page-number ${currentPreviewPage === idx + 1 ? 'active' : ''}`}
                                                    onClick={() => setCurrentPreviewPage(idx + 1)}
                                                >
                                                    {idx + 1}
                                                </button>
                                            ))}
                                        </div>

                                        {/* Nội dung câu hỏi */}
                                        <div className="question-display">
                                            <p className="q-header">
                                                <strong>Câu {currentPreviewPage}</strong> (Một đáp án)
                                            </p>
                                            
                                            <p 
                                                className="q-text"
                                                dangerouslySetInnerHTML={{ __html: currentQuestion?.content }}
                                            ></p>

                                            {/* Danh sách đáp án (Grid 2 cột) */}
                                            <div className="answers-grid">
                                                {currentQuestion?.answers.map((ans, idx) => (
                                                    <div key={idx} className="answer-item">
                                                        {ans.isCorrect ? (
                                                            <FaCheckCircle className="icon-status correct" />
                                                        ) : (
                                                            <FaTimesCircle className="icon-status incorrect" />
                                                        )}
                                                        
                                                        <span className="ans-text">
                                                            <strong>{String.fromCharCode(65 + idx)}.</strong> {ans.content}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                    </div>
                                )}
                            </div>
                        </div>

                    </div>
                </main>
            </div>
            
            <GuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
        </div>
    );
};

export default CreateQuizText;