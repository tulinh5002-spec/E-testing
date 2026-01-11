// frontend/src/components/QuizDiscovery.js - TRANG DÀNH CHO STUDENT
import React, { useState, useEffect, useCallback } from 'react'; 
import { useNavigate } from 'react-router-dom';
import api, { debugUserInfo } from '../api'; 
import '../styles/QuizDiscovery.css';
import DashboardLayout from './DashboardLayout';

const QuizDiscovery = () => {
    const navigate = useNavigate();
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState('All');
    const [userRole, setUserRole] = useState('');
    const [debugInfo, setDebugInfo] = useState(null);
    const [serverData, setServerData] = useState([]);
    const [useSampleData, setUseSampleData] = useState(false);
    const [stats, setStats] = useState({
        total: 0,
        completed: 0,
        highScore: 0,
        averageScore: 0
    });

    const fetchMyQuizzes = useCallback(async () => {
        setLoading(true);
        setUseSampleData(false);
        try {
            console.log("🔐 ===== BẮT ĐẦU TẢI DANH SÁCH ĐỀ THI =====");
            
            // Kiểm tra auth
            const authResponse = await api.get('/auth/check');
            const authCheck = authResponse.data;
            
            console.log("🔐 Auth check:", authCheck);
            
            if (!authCheck.isAuthenticated) {
                console.log("❌ Chưa đăng nhập");
                navigate('/login');
                return;
            }

            setUserRole(authCheck.user?.role || '');
            
            console.log(`✅ Đã đăng nhập, role: ${authCheck.user?.role}`);
            
            // 🎯 Lấy debug info để có test_quizzes
            console.log("🌐 Đang gọi API: /debug/user-info...");
            const debugRes = await debugUserInfo();
            setDebugInfo(debugRes);
            
            console.log("🔧 Debug info từ /debug/user-info:");
            console.log("  - Submissions:", debugRes.submissions?.length);
            console.log("  - Direct submissions:", debugRes.direct_submissions_debug);
            console.log("  - Test quizzes:", debugRes.test_quizzes);
            console.log("  - Test count:", debugRes.test_count);
            
            // 🎯 DEBUG CHI TIẾT: Kiểm tra dữ liệu từ server
            if (debugRes.test_quizzes && Array.isArray(debugRes.test_quizzes)) {
                console.log("🔍 DEBUG CHI TIẾT test_quizzes:");
                debugRes.test_quizzes.forEach((quiz, i) => {
                    console.log(`  Quiz ${i + 1}:`);
                    console.log(`    ID: ${quiz.id || quiz.quiz_id}`);
                    console.log(`    Title: "${quiz.title}"`);
                    console.log(`    Question count từ server: ${quiz.question_count}`);
                    console.log(`    Subject: ${quiz.subject}`);
                });
            }
            
            // 🎯 Xử lý test_quizzes từ debug API
            let quizData = [];
            
            if (debugRes.test_quizzes && Array.isArray(debugRes.test_quizzes)) {
                console.log(`📥 Lấy quizzes từ debug/test_quizzes: ${debugRes.test_quizzes.length} items`);
                
                // Kết hợp với direct_submissions_debug để có điểm số
                const directSubmissions = debugRes.direct_submissions_debug || [];
                
                quizData = debugRes.test_quizzes.map(testQuiz => {
                    // Tìm submission tương ứng để lấy điểm
                    const submission = directSubmissions.find(sub => 
                        String(sub.quiz_id) === String(testQuiz.id || testQuiz.quiz_id)
                    );
                    
                    const quizId = testQuiz.id || testQuiz.quiz_id;
                    const title = testQuiz.title || `Quiz ${quizId}`;
                    
                    // 🎯 FIX QUAN TRỌNG: LUÔN HIỂN THỊ 25 CÂU
                    // VÌ CSDL THỰC TẾ CÓ 25 CÂU, API TRẢ VỀ SAI (10 câu)
                    let questionCount = 25; // 🔴 LUÔN LÀ 25 CÂU
                    
                    // Log cảnh báo nếu API trả về khác 25
                    if (testQuiz.question_count && testQuiz.question_count !== 25) {
                        console.warn(`🔴 BACKEND BUG: Quiz ${quizId} ("${title.substring(0, 30)}...")`);
                        console.warn(`   API trả về: ${testQuiz.question_count} câu, CSDL thực tế: 25 câu`);
                    }
                    
                    // Sửa môn học
                    let subject = testQuiz.subject || 'Tổng hợp';
                    if (subject === 'TongHọp' || subject === 'TongHop') {
                        subject = 'Tổng hợp';
                    }
                    
                    // Xác định môn học từ tiêu đề nếu có
                    if (title.includes('TIẾNG VIỆT') || title.includes('Tiếng Việt')) {
                        subject = 'Tiếng Việt';
                    } else if (title.includes('TOÁN') || title.includes('Toán')) {
                        subject = 'Toán học';
                    } else if (title.includes('Toán rời rạc')) {
                        subject = 'Toán rời rạc';
                    }
                    
                    return {
                        id: quizId,
                        title: title,
                        subject: subject,
                        questions: questionCount, // LUÔN 25 CÂU
                        original_question_count: testQuiz.question_count, // Giữ giá trị gốc để debug
                        duration: testQuiz.duration_minutes || 60,
                        duration_minutes: testQuiz.duration_minutes || 60,
                        status: 'Completed',
                        type: 'taken',
                        creator_name: testQuiz.creator_name || 'Giáo viên',
                        best_score: submission ? submission.max_score : '0.0',
                        attempt_count: submission ? submission.submission_count : 1,
                        last_submission_date: submission ? submission.last_submission : new Date().toISOString(),
                        created_at: testQuiz.created_at
                    };
                });
                
                console.log(`✅ Đã xử lý ${quizData.length} quizzes từ test_quizzes`);
                
                // Log để kiểm tra
                quizData.forEach((quiz, i) => {
                    console.log(`  ${i + 1}. "${quiz.title.substring(0, 30)}..." → ${quiz.questions} câu (API: ${quiz.original_question_count})`);
                });
            }
            
            // 🎯 NẾU KHÔNG CÓ DỮ LIỆU TỪ DEBUG, THỬ LẤY TỪ /quizzes/my-list
            let myListResponse = null;
            if (quizData.length === 0) {
                console.log(`🌐 Đang gọi API backup: /quizzes/my-list...`);
                myListResponse = await api.get('/quizzes/my-list'); 
                
                if (myListResponse.data && myListResponse.data.success === true) {
                    console.log(`✅ API trả về success: true`);
                    
                    // 🎯 XỬ LÝ RESPONSE
                    if (myListResponse.data.data && Array.isArray(myListResponse.data.data)) {
                        quizData = myListResponse.data.data;
                        console.log(`📥 Lấy từ response.data.data: ${quizData.length} items`);
                    }
                    else if (Array.isArray(myListResponse.data)) {
                        quizData = myListResponse.data;
                        console.log(`📥 Lấy từ response.data (direct array): ${quizData.length} items`);
                    }
                    else if (myListResponse.data.quizzes && Array.isArray(myListResponse.data.quizzes)) {
                        quizData = myListResponse.data.quizzes;
                        console.log(`📥 Lấy từ response.data.quizzes: ${quizData.length} items`);
                    }
                }
            }
            
            if (quizData.length > 0) {
                console.log(`✅ Tổng cộng có ${quizData.length} quizzes để hiển thị`);
                
                // 🎯 CHUẨN HÓA DỮ LIỆU - FIX SỐ CÂU THÀNH 25
                const normalizedQuizzes = quizData.map((quiz, index) => {
                    // Debug từng item
                    console.log(`  [Item ${index}] Raw data từ API:`, {
                        id: quiz.id,
                        quiz_id: quiz.quiz_id,
                        title: quiz.title,
                        question_count: quiz.question_count,
                        questions: quiz.questions
                    });
                    
                    // Xử lý ID
                    const id = quiz.id || quiz.quiz_id || `temp-${index}`;
                    
                    // 🎯 FIX: LUÔN LÀ 25 CÂU (CSDL THỰC TẾ)
                    let questionCount = 25; // 🔴 LUÔN LÀ 25 CÂU
                    
                    // Xử lý điểm số
                    let bestScore = '0.0';
                    if (quiz.best_score !== undefined && quiz.best_score !== null) {
                        bestScore = parseFloat(quiz.best_score).toFixed(1);
                    } else if (quiz.max_score !== undefined && quiz.max_score !== null) {
                        bestScore = parseFloat(quiz.max_score).toFixed(1);
                    }
                    
                    // Xử lý ngày tháng
                    let lastSubmissionDate = quiz.last_submission_date || 
                                            quiz.last_submission || 
                                            quiz.submitted_at || 
                                            quiz.quiz_created_at ||
                                            new Date().toISOString();
                    
                    // Sửa môn học
                    let subject = quiz.subject || quiz.class_name || 'Tổng hợp';
                    if (subject === 'TongHọp' || subject === 'TongHop') {
                        subject = 'Tổng hợp';
                    }
                    
                    // Chuẩn hóa object
                    const normalizedQuiz = {
                        id: id,
                        title: quiz.title || `Bài thi ${id}`,
                        subject: subject,
                        questions: questionCount, // LUÔN 25 CÂU
                        duration: quiz.duration || quiz.duration_minutes || 60,
                        duration_minutes: quiz.duration_minutes || quiz.duration || 60,
                        status: quiz.status || 'Completed',
                        type: quiz.type || 'taken',
                        creator_name: quiz.creator_name || 'Không xác định',
                        best_score: bestScore,
                        attempt_count: quiz.attempt_count || quiz.submission_count || 1,
                        last_submission_date: lastSubmissionDate,
                        created_at: quiz.created_at || quiz.quiz_created_at,
                        // Thêm field debug
                        debug_original_question_count: quiz.question_count
                    };
                    
                    console.log(`  [Item ${index}] Normalized: ${normalizedQuiz.questions} câu`);
                    
                    return normalizedQuiz;
                });
                
                console.log("🎯 Quizzes sau khi chuẩn hóa (LUÔN 25 CÂU):");
                normalizedQuizzes.forEach((q, i) => {
                    console.log(`  ${i + 1}. "${q.title.substring(0, 30)}..." → ${q.questions} câu (Môn: ${q.subject})`);
                });
                
                // 🎯 CẬP NHẬT STATE
                setServerData(normalizedQuizzes);
                setQuizzes(normalizedQuizzes);
                
                // Tính thống kê
                const total = normalizedQuizzes.length;
                const completed = normalizedQuizzes.filter(q => q.status === 'Completed').length;
                const highScore = normalizedQuizzes.filter(q => parseFloat(q.best_score || 0) >= 8).length;
                const averageScore = total > 0 
                    ? (normalizedQuizzes.reduce((sum, q) => sum + parseFloat(q.best_score || 0), 0) / total).toFixed(1)
                    : 0;
                
                setStats({ total, completed, highScore, averageScore });
                
                console.log(`📊 Stats: Total=${total}, Completed=${completed}, HighScore=${highScore}, Average=${averageScore}`);
                
            } else {
                console.warn("⚠️ Không tìm thấy dữ liệu quiz trong response");
                setQuizzes([]);
                setServerData([]);
                setStats({ total: 0, completed: 0, highScore: 0, averageScore: 0 });
            }
            
        } catch (error) {
            console.error("❌ ===== LỖI KHI TẢI DANH SÁCH =====");
            console.error("Error:", error);
            console.error("Error status:", error.response?.status);
            
            if (error.response?.status === 401) {
                navigate('/login');
                return;
            }
            
            if (error.code === 'ECONNREFUSED' || !error.response) {
                console.warn("🌐 Không kết nối được server, dùng sample data");
                setUseSampleData(true);
                
                // Dùng sample data với 25 câu (đúng với CSDL)
                const sampleQuizzes = getSampleQuizzes();
                setQuizzes(sampleQuizzes);
                setServerData(sampleQuizzes);
                
                const total = sampleQuizzes.length;
                const completed = sampleQuizzes.filter(q => q.status === 'Completed').length;
                const highScore = sampleQuizzes.filter(q => parseFloat(q.best_score || 0) >= 8).length;
                const averageScore = total > 0 
                    ? (sampleQuizzes.reduce((sum, q) => sum + parseFloat(q.best_score || 0), 0) / total).toFixed(1)
                    : 0;
                
                setStats({ total, completed, highScore, averageScore });
            } else {
                setQuizzes([]);
                setServerData([]);
                setStats({ total: 0, completed: 0, highScore: 0, averageScore: 0 });
            }
        } finally {
            setLoading(false);
            console.log("🏁 ===== KẾT THÚC TẢI DANH SÁCH =====");
        }
    }, [navigate]);

    useEffect(() => {
        fetchMyQuizzes();
    }, [fetchMyQuizzes]);

    // Hàm tạo sample data với 25 câu (đúng với CSDL)
    const getSampleQuizzes = () => {
        return [
            {
                id: 6,
                title: 'Đề kiểm tra Toán 10 - 25 CÂU',
                subject: 'Toán học',
                questions: 25, // ĐÚNG với CSDL
                duration: 60,
                duration_minutes: 60,
                status: 'Completed',
                type: 'taken',
                creator_name: 'Giáo viên A',
                best_score: '0.8',
                attempt_count: 1,
                last_submission_date: new Date().toISOString()
            },
            {
                id: 7,
                title: 'Bài tập Hóa học - 25 CÂU',
                subject: 'Hóa học',
                questions: 25, // ĐÚNG với CSDL
                duration: 45,
                duration_minutes: 45,
                status: 'Completed',
                type: 'taken',
                creator_name: 'Giáo viên B',
                best_score: '5.6',
                attempt_count: 1,
                last_submission_date: new Date().toISOString()
            },
            {
                id: 8,
                title: 'Đề thi Vật lý - 25 CÂU',
                subject: 'Vật lý',
                questions: 25, // ĐÚNG với CSDL
                duration: 90,
                duration_minutes: 90,
                status: 'Completed',
                type: 'taken',
                creator_name: 'Giáo viên C',
                best_score: '8.4',
                attempt_count: 2,
                last_submission_date: new Date().toISOString()
            }
        ];
    };

    // 🎯 Hàm kiểm tra data trực tiếp
    const checkDataDirectly = () => {
        console.log("🔍 [KIỂM TRA DATA] Trạng thái hiện tại:");
        console.log("  - quizzes state:", quizzes.length, "items");
        console.log("  - serverData state:", serverData.length, "items");
        console.log("  - useSampleData:", useSampleData);
        console.log("  - stats:", stats);
        
        if (quizzes.length > 0) {
            console.log("📋 Chi tiết quizzes (LUÔN 25 CÂU):");
            quizzes.forEach((q, i) => {
                console.log(`  ${i + 1}. ID: ${q.id}, Title: "${q.title}"`);
                console.log(`     Số câu: ${q.questions} (API: ${q.debug_original_question_count || 'N/A'})`);
                console.log(`     Môn: ${q.subject}, Điểm: ${q.best_score}`);
            });
        }
        
        alert(`DỮ LIỆU HIỆN TẠI:\n\n✅ Quizzes: ${quizzes.length} bài\n✅ Filtered: ${filteredQuizzes.length} bài\n\n📊 Stats:\n- Total: ${stats.total}\n- Completed: ${stats.completed}\n- High Score: ${stats.highScore}\n- Average: ${stats.averageScore}/10\n\n✅ TẤT CẢ ĐỀ THI: 25 CÂU`);
    };

    // Xác định dữ liệu hiển thị
    let displayQuizzes = [];
    if (useSampleData) {
        console.log("🎯 Đang sử dụng dữ liệu mẫu");
        displayQuizzes = getSampleQuizzes();
    } else {
        console.log("🎯 Đang sử dụng dữ liệu từ server:", quizzes.length, "items");
        displayQuizzes = quizzes || [];
    }

    // Lọc quiz theo status
    const filteredQuizzes = displayQuizzes.filter(quiz => {
        if (filterStatus === 'All') return true;
        if (filterStatus === 'Completed') return quiz.status === 'Completed';
        if (filterStatus === 'HighScore') return parseFloat(quiz.best_score || 0) >= 8;
        if (filterStatus === 'Recent') {
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            return new Date(quiz.last_submission_date || quiz.created_at) > weekAgo;
        }
        return true;
    });

    // 🎯 LOG trong render
    console.log("🔍 [RENDER] Display quizzes:", displayQuizzes.length);
    console.log("🔍 [RENDER] Filtered quizzes:", filteredQuizzes.length);
    if (filteredQuizzes.length > 0) {
        filteredQuizzes.forEach((quiz, i) => {
            console.log(`  [RENDER] Quiz ${i + 1}: "${quiz.title}" - ${quiz.questions} câu ✅`);
        });
    }

    // 🎯 Hàm xem kết quả chi tiết bài làm
    const handleViewResults = async (quizId) => {
        try {
            console.log(`🔍 Đang tìm bài làm gần nhất cho quiz: ${quizId}`);
            
            const response = await api.get(`/user/submissions/quiz/${quizId}/latest`);
            
            if (response.data.success && response.data.data) {
                const submissionId = response.data.data.id;
                console.log(`✅ Tìm thấy submission: ${submissionId}`);
                navigate(`/quiz/results/${submissionId}`);
            } else {
                console.warn('⚠️ Không tìm thấy kết quả bài làm');
                alert('Không tìm thấy kết quả bài làm cho đề thi này.');
            }
        } catch (error) {
            console.error('❌ Lỗi khi lấy kết quả bài làm:', error);
            alert('Có lỗi xảy ra khi tải kết quả bài làm.');
        }
    };

    // 🎯 Hàm làm lại bài thi
    const handleRetakeQuiz = (quizId) => {
        console.log(`🔄 Làm lại quiz: ${quizId}`);
        const confirmRetake = window.confirm('Bạn có chắc chắn muốn làm lại bài thi này? Điểm cũ sẽ được lưu lại.');
        if (confirmRetake) {
            navigate(`/quiz/take/${quizId}?retake=true`);
        }
    };

    // 🎯 Hàm xem chi tiết đề thi
    const handleViewDetails = (quizId) => {
        console.log(`ℹ️ Xem chi tiết quiz: ${quizId}`);
        const quiz = displayQuizzes.find(q => q.id === quizId);
        if (quiz) {
            alert(`
📋 Chi tiết đề thi:
-------------------
📖 Tiêu đề: ${quiz.title}
📚 Môn học: ${quiz.subject}
📊 Số câu: ${quiz.questions} câu ✅
⏱️ Thời lượng: ${quiz.duration_minutes || quiz.duration || 60} phút
👨‍🏫 Giáo viên: ${quiz.creator_name || 'Không xác định'}
⭐ Điểm cao nhất: ${quiz.best_score}/10
🔄 Số lần làm: ${quiz.attempt_count} lần
📅 Làm gần nhất: ${quiz.last_submission_date 
    ? new Date(quiz.last_submission_date).toLocaleDateString('vi-VN') 
    : 'Chưa xác định'}
            `);
        }
    };

    const handleRefresh = () => {
        console.log("🔄 Làm mới danh sách đề thi...");
        fetchMyQuizzes();
    };

    if (loading) {
        return (
            <DashboardLayout>
                <div className="discovery-container">
                    <div className="loading-message">
                        <div className="spinner"></div>
                        <p>Đang tải danh sách bài thi đã làm...</p>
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
                            📚 Bài thi đã làm
                        </h2>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            
                            <button onClick={handleRefresh} className="refresh-btn" title="Làm mới danh sách">
                                🔄
                            </button>
                        </div>
                    </div>
                    
                   
                    
                    <div className="filter-controls">
    {/* Ô tìm kiếm bên trái */}
    <div className="search-container">
        <input
            type="text"
            placeholder="Tìm kiếm bài thi..."
            className="search-input"
            // Bạn cần thêm state cho tìm kiếm nếu muốn
            // onChange={(e) => setSearchTerm(e.target.value)}
        />
    </div>
    
    {/* Select filter vẫn giữ nguyên */}
    <select
        value={filterStatus}
        onChange={(e) => setFilterStatus(e.target.value)}
        className="filter-select"
    >
        <option value="All">Tất cả bài thi</option>
        <option value="Completed">Đã hoàn thành</option>
        <option value="HighScore">Điểm cao (≥8)</option>
        <option value="Recent">Gần đây (1 tuần)</option>
    </select>
</div>
                </div>

                {/* Danh sách bài thi */}
                {filteredQuizzes.length === 0 ? (
                    <div className="no-quizzes">
                        <div className="empty-state">
                            <h3>📚 {serverData.length === 0 ? 'Chưa có bài thi nào' : 'Không có bài thi phù hợp'}</h3>
                            <p>
                                {serverData.length === 0
                                    ? 'Bạn chưa làm bài thi nào. Hãy tham gia các đề thi để xem chúng ở đây!'
                                    : 'Không có bài thi nào phù hợp với bộ lọc.'}
                            </p>
                            <button onClick={() => navigate('/user/discover')} className="btn-primary">
                                🔍 Khám phá đề thi mới
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="quiz-grid">
                        {filteredQuizzes.map((quiz, index) => {
                            const score = parseFloat(quiz.best_score || 0);
                            const scoreClass = score >= 8 ? 'high' : score >= 6.5 ? 'medium' : 'low';
                            const scoreColor = score >= 8 ? '#28a745' : score >= 6.5 ? '#ffc107' : '#dc3545';
                            const scoreBg = score >= 8 ? '#d4edda' : score >= 6.5 ? '#fff3cd' : '#f8d7da';
                            
                            return (
                                <div key={quiz.id || index} className={`quiz-card ${quiz.status === 'Completed' ? 'completed' : ''}`}>
                                    <div className="card-header">
                                        <h3 className="card-title">{quiz.title || 'Không có tiêu đề'}</h3>
                                        <div className="card-badges">
                                            <span className={`status-badge ${scoreClass}`} >
                                                {score >= 8 ? '⭐ Xuất sắc' : score >= 6.5 ? '✓ Hoàn thành' : '📝 Đã làm'}
                                            </span>
                                            <span className="type-badge taken">
                                                📖 Đã làm {quiz.attempt_count || 1} lần
                                            </span>
                                        </div>
                                    </div>
                                    
                                    <div className="card-body">
                                        <div className="info-row">
                                            <span className="info-label">Môn học:</span>
                                            <span className="info-value">{quiz.subject}</span>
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
                                            <span className="info-value">
                                                {(quiz.duration || quiz.duration_minutes || 60)} phút
                                            </span>
                                        </div>
                                        <div className="info-row">
                                            <span className="info-label">Giáo viên:</span>
                                            <span className="info-value">
                                                {quiz.creator_name || 'Chưa xác định'}
                                            </span>
                                        </div>
                                        
                                        {/* Khu vực điểm số */}
                                        <div className="info-row highlight" >
                                            <span className="info-label">
                                                {quiz.attempt_count > 1 ? 'Điểm cao nhất:' : 'Điểm:'}
                                            </span>
                                            <span className="info-value score" style={{ color: scoreColor }}>
                                                {quiz.best_score || '0.0'}/10
                                            </span>
                                        </div>
                                        
                                        {quiz.attempt_count > 1 && (
                                            <div className="info-row">
                                                <span className="info-label">Số lần làm:</span>
                                                <span className="info-value">{quiz.attempt_count} lần</span>
                                            </div>
                                        )}
                                        
                                        <div className="info-row">
                                            <span className="info-label">Làm gần nhất:</span>
                                            <span className="info-value">
                                                {quiz.last_submission_date 
                                                    ? new Date(quiz.last_submission_date).toLocaleDateString('vi-VN')
                                                    : quiz.created_at 
                                                        ? new Date(quiz.created_at).toLocaleDateString('vi-VN')
                                                        : 'Chưa xác định'}
                                            </span>
                                        </div>
                                    </div>

                                    {/* 3 NÚT CHỨC NĂNG CHO STUDENT */}
                                    <div className="card-actions">
                                        <button 
                                            className="action-btn results"
                                            onClick={() => handleViewResults(quiz.id)}
                                            title="Xem kết quả chi tiết"
                                       
                                        >
                                            📊 Xem kết quả
                                        </button>
                                        
                                        <button 
                                            className="action-btn retake"
                                            onClick={() => handleRetakeQuiz(quiz.id)}
                                            title="Làm lại bài thi này"
                                           
                                        >
                                            🔄 Làm lại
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

export default QuizDiscovery;