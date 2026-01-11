import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import mammoth from 'mammoth';
import '../pages/styles/CreateQuiz.css';
import '../pages/styles/QuizList.teacher.css';
import logo from '../assets/image/E.png';
import defaultAvatar from '../assets/image/avata.avif';

import {
    FaCloudUploadAlt, FaFileWord, FaTrashAlt,
    FaSpinner, FaArrowRight, FaCheckCircle, FaTimesCircle, FaCog, FaArrowLeft
} from 'react-icons/fa';
import { BiLeftArrowAlt } from "react-icons/bi";

const sidebarItems = [
    { name: 'Cá nhân', icon: '👤' },
    { name: 'Khám phá đề thi', icon: '🔍' },
    {
        name: 'Quản lý', icon: '⚙️', subItems: [
            { name: 'Đề thi', icon: '📄', active: true },

            { name: 'Cài đặt', icon: '🔧' },
        ]
    },
];

const CreateQuizEditor = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState({ fullName: 'Người dùng', avatar: defaultAvatar });

    // State xử lý file
    const [selectedFile, setSelectedFile] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [questions, setQuestions] = useState([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [rightPanelView, setRightPanelView] = useState('question');

    // State cấu hình
    const [quizConfig, setQuizConfig] = useState({
        title: "", grade: "", subject: "", purpose: "", price: "free", description: ""
    });

    // 🟢 CÁC STATE BỊ THIẾU ĐÃ ĐƯỢC THÊM VÀO ĐÂY
    const [otherPurpose, setOtherPurpose] = useState('');
    const [visibility, setVisibility] = useState('public'); // Mặc định công khai
    const [status, setStatus] = useState('published');      // Mặc định đã xuất bản
    const [level, setLevel] = useState('');                 // Trình độ (Tiểu học, THCS...)

    useEffect(() => {
        const fetchUserInfo = async () => {
            try {
                const res = await api.get('/auth/check');
                if (res.data?.isAuthenticated) {
                    setUser({ fullName: res.data.user.full_name, avatar: res.data.user.avatar });
                }
            } catch (error) { console.error(error); }
        };
        fetchUserInfo();
    }, []);

    const handleGoBack = () => navigate(-1);

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setSelectedFile(file);
        setQuizConfig(prev => ({ ...prev, title: file.name.replace(/\.[^/.]+$/, "") }));
        setIsProcessing(true);

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const arrayBuffer = event.target.result;
                const options = { styleMap: ["highlight => mark", "b => strong", "u => u"] };
                const result = await mammoth.convertToHtml({ arrayBuffer: arrayBuffer }, options);
                const parsedQuestions = parseHtmlToQuestions(result.value);

                if (parsedQuestions.length === 0) {
                    alert("Không tìm thấy câu hỏi!");
                } else {
                    setQuestions(parsedQuestions);
                    setCurrentQuestionIndex(0);
                    setRightPanelView('question');
                }
            } catch (error) { alert("Lỗi khi đọc file."); }
            finally { setIsProcessing(false); }
        };
        reader.readAsArrayBuffer(file);
    };

    const parseHtmlToQuestions = (htmlString) => {
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlString, 'text/html');
        const elements = doc.body.querySelectorAll('p, li, tr');
        const questions = [];
        let currentQuestion = null;
        const questionRegex = /^(Câu\s+\d+|Bài\s+\d+|\d+\.)[\s:.]+(.*)/i;
        const optionRegex = /^([A-D])[\s:.)]+(.*)/i;

        elements.forEach((el) => {
            let text = el.textContent.trim();
            if (!text) return;
            const qMatch = text.match(questionRegex);
            if (qMatch) {
                if (currentQuestion) questions.push(currentQuestion);
                currentQuestion = { id: questions.length + 1, text: qMatch[2] || text, options: [] };
                return;
            }
            const optMatch = text.match(optionRegex);
            if (optMatch && currentQuestion) {
                const htmlContent = el.innerHTML;
                const isCorrect = htmlContent.includes('<mark>') || htmlContent.includes('strong') || htmlContent.includes('<b>') || htmlContent.includes('<u>') || text.startsWith('*');
                currentQuestion.options.push({
                    id: optMatch[1].toUpperCase(),
                    text: optMatch[2].replace(/^\*/, '').trim(),
                    isCorrect: isCorrect
                });
            } else if (currentQuestion && currentQuestion.options.length === 0) {
                currentQuestion.text += " " + text;
            }
        });
        if (currentQuestion) questions.push(currentQuestion);
        return questions;
    };

    const handleRemoveFile = () => {
        setSelectedFile(null);
        setQuestions([]);
    };

    const handleSelectQuestion = (index) => {
        setCurrentQuestionIndex(index);
        setRightPanelView('question');
    };

    const handleContinue = () => {
        setRightPanelView('config');
    };

    const handleCancelConfig = () => {
        setRightPanelView('question');
    }

    const handleFinalSave = async () => {
        if (!quizConfig.title.trim()) return alert("Vui lòng nhập tên đề thi!");

        // Xử lý mục đích tạo đề
        let finalPurpose = quizConfig.purpose;
        if (finalPurpose === 'other') {
            finalPurpose = otherPurpose; 
        }
        if (!finalPurpose) finalPurpose = 'test';

        const payload = {
            title: quizConfig.title,
            description: quizConfig.description,
            grade: quizConfig.grade,
            subject: quizConfig.subject,
            price_config: quizConfig.price,
            type: finalPurpose,
            
            // 🟢 THÊM CÁC TRƯỜNG MỚI VÀO PAYLOAD ĐỂ GỬI LÊN SERVER
            visibility: visibility,
            status: status,
            level: level || "Unknown", // Nếu chưa chọn thì để mặc định hoặc bắt buộc chọn
            duration_minutes: 45,      // Mặc định thời gian làm bài nếu chưa có input

            questions: questions.map(q => ({
                content: q.text,
                answers: q.options.map(opt => ({ content: opt.text, is_correct: opt.isCorrect }))
            }))
        };

        try {
            console.log("Sending payload:", payload); // Log để kiểm tra dữ liệu gửi đi
            const res = await api.post('/quizzes', payload);
            if (res.data?.success) { 
                alert("Lưu thành công!"); 
                navigate('/teacher/quiz-list'); 
            } else {
                alert("Lỗi: " + (res.data?.message || "Không lưu được"));
            }
        } catch (err) { 
            console.error(err);
            alert("Lỗi server"); 
        }
    };

    return (
        <div className="eduquiz-dashboard">
            <header className="main-header">
                <div className="header-branding"><img src={logo} alt="EduQuiz" className="header-logo" /><span className="user-name-display">{user.fullName}</span></div>
                <div className="header-actions"><button className="btn-error">Báo lỗi</button><img src={user.avatar} alt="Avatar" className="header-avatar" onError={(e) => e.target.src = defaultAvatar} /></div>
            </header>

            <div className="main-content-area">
                <nav className="main-sidebar">
                    {sidebarItems.map((item, index) => (
                        <div key={index} className="sidebar-item-group">
                            <div className={`sidebar-item ${item.subItems ? 'parent' : ''}`}>{item.icon} {item.name}</div>
                            {item.subItems && <div className="submenu">{item.subItems.map((sub, i) => <div key={i} className={`sidebar-subitem ${sub.active ? 'active' : ''}`}>{sub.icon} {sub.name}</div>)}</div>}
                        </div>
                    ))}
                </nav>

                <main className="create-quiz-main">
                    <div className="top-bar-action">
                        <button className="btn-back-red" onClick={handleGoBack}><BiLeftArrowAlt /> Quay lại</button>
                        <h2 className="page-heading" style={{ margin: 0 }}>Tạo đề từ tập tin</h2>
                        <div></div>
                    </div>

                    <div className="upload-container-wrapper">
                        {!questions.length ? (
                            <div className="upload-section">
                                <div className="upload-box-dashed">
                                    {!selectedFile ? (
                                        <>
                                            <FaCloudUploadAlt className="icon-cloud" />
                                            <h3>Chọn file Word (.docx)</h3>
                                            <p className="upload-hint">Quy tắc: Bôi vàng, in đậm hoặc gạch chân đáp án đúng.</p>
                                            <input type="file" id="fileUpload" className="hidden-input" accept=".docx" onChange={handleFileChange} />
                                            <label htmlFor="fileUpload" className="btn-select-file">Chọn tập tin</label>
                                        </>
                                    ) : (
                                        <div className="file-processing-view">
                                            {isProcessing ? <div className="processing-state"><FaSpinner className="icon-spin" size={30} /><p>Đang phân tích...</p></div> : <p>Đã chọn: <strong>{selectedFile.name}</strong></p>}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="preview-layout-split">

                                {/* 1. SIDEBAR GRID */}
                                {rightPanelView === 'question' && (
                                    <div className="preview-sidebar-grid">
                                        <h4>Danh sách câu hỏi ({questions.length})</h4>
                                        <div className="question-grid-container">
                                            {questions.map((q, idx) => (
                                                <button
                                                    key={q.id}
                                                    className={`grid-btn ${currentQuestionIndex === idx ? 'active' : ''}`}
                                                    onClick={() => handleSelectQuestion(idx)}
                                                >
                                                    {idx + 1}
                                                </button>
                                            ))}
                                        </div>

                                        <div className="sidebar-config-btn-area">
                                            <button className="btn-config-sidebar" onClick={handleContinue}>
                                                <FaCog /> Cấu hình chung
                                            </button>
                                        </div>

                                        <div className="sidebar-footer">
                                            <button className="btn-reupload-text" onClick={handleRemoveFile}><FaTrashAlt /> Tải file khác</button>
                                        </div>
                                    </div>
                                )}

                                {/* 2. CỘT PHẢI */}
                                <div className="preview-detail-area">

                                    {/* VIEW 1: CHI TIẾT CÂU HỎI */}
                                    {rightPanelView === 'question' && (
                                        <>
                                            <div className="detail-header" style={{ justifyContent: 'flex-end' }}>
                                                <button className="btn-save-primary" onClick={handleContinue}>
                                                    Tiếp tục <FaArrowRight />
                                                </button>
                                            </div>
                                            <div className="current-question-card">
                                                <h3 className="q-title-large">Câu {currentQuestionIndex + 1} <span className="tag-mode">(Một đáp án)</span></h3>
                                                <p className="q-content-text">{questions[currentQuestionIndex].text}</p>
                                                <div className="q-options-list">
                                                    {questions[currentQuestionIndex].options.map((opt) => (
                                                        <div key={opt.id} className={`option-item ${opt.isCorrect ? 'is-correct' : 'is-wrong'}`}>
                                                            {opt.isCorrect ? <FaCheckCircle className="opt-icon green" /> : <FaTimesCircle className="opt-icon red" />}
                                                            <span className="opt-label">{opt.id}.</span>
                                                            <span className="opt-text">{opt.text}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </>
                                    )}

                                    {/* VIEW 2: FORM CẤU HÌNH */}
                                    {rightPanelView === 'config' && (
                                        <div className="config-form-container full-width">

                                            <div className="config-scroll-area centered-form" style={{ paddingTop: '20px' }}>
                                                <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#333' }}>Thông tin đề thi</h3>

                                                <div className="form-group">
                                                    <label>Tên đề thi <span className="red">*</span></label>
                                                    <input type="text" className="input-field" value={quizConfig.title} onChange={(e) => setQuizConfig({ ...quizConfig, title: e.target.value })} />
                                                </div>

                                                <div className="form-group">
                                                    <label>Chế độ chia sẻ <span className="required">*</span></label>
                                                    <select
                                                        className="input-select"
                                                        value={visibility} // Đã thêm state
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
                                                        value={level} // Đã thêm state
                                                        onChange={(e) => setLevel(e.target.value)}
                                                    >
                                                        <option value="">Chọn trình độ</option>
                                                        <option value="Tieuhoc">Tiểu học</option>
                                                        <option value="THCS">THCS</option>
                                                        <option value="THPT">THPT</option>
                                                        <option value="Daihoc">Đại học</option>
                                                    </select>
                                                </div>

                                                

                                                <div className="form-group">
                                                    <label>Mục đích tạo đề <span className="required">*</span></label>
                                                    <select
                                                        className="input-field"
                                                        value={quizConfig.purpose}
                                                        onChange={(e) => {
                                                            setQuizConfig({ ...quizConfig, purpose: e.target.value });
                                                            if (e.target.value !== 'other') setOtherPurpose('');
                                                        }}
                                                    >
                                                        <option value="">---Chọn mục đích---</option>
                                                        <option value="homework">Bài tập </option>
                                                        <option value="test_15">Bài kiểm tra</option>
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

                                                    {quizConfig.purpose === 'other' && (
                                                        <input
                                                            type="text"
                                                            className="input-text mt-2"
                                                            placeholder="Nhập mục đích..."
                                                            value={otherPurpose}
                                                            onChange={(e) => setOtherPurpose(e.target.value)}
                                                            style={{ marginTop: '10px', borderColor: '#3b82f6', width: '100%', padding: '10px 15px', borderRadius: '6px', border: '1px solid #e5e7eb', outline: 'none' }}
                                                        />
                                                    )}
                                                </div>

                                                <div className="form-group">
                                                    <label>Trạng thái <span className="required">*</span></label>
                                                    <select
                                                        className="input-select"
                                                        value={status} // Đã thêm state
                                                        onChange={(e) => setStatus(e.target.value)}
                                                    >
                                                        <option value="published">Đã xuất bản</option>
                                                        <option value="draft">Bản nháp</option>
                                                    </select>
                                                    <small className="hint">Đề thi xuất bản sẽ hiển thị công khai</small>
                                                </div>

                                                

                                                <div className="form-group">
                                                    <label>Mô tả</label>
                                                    <textarea className="input-field textarea" placeholder="Nhập mô tả ..." value={quizConfig.description} onChange={(e) => setQuizConfig({ ...quizConfig, description: e.target.value })} ></textarea>
                                                </div>
                                            </div>

                                            <div className="config-footer-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <button className="btn-back-red" onClick={handleCancelConfig}>
                                                    <BiLeftArrowAlt /> Quay lại xem câu hỏi
                                                </button>
                                                <button className="btn-save-final" onClick={handleFinalSave}>Lưu đề thi</button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
};

export default CreateQuizEditor;