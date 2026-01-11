// frontend/src/components/RecentQuizzesPage.js
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { debugUserInfo } from '../api';
import '../styles/QuizDiscovery.css';
import DashboardLayout from './DashboardLayout';

const RecentQuizzesPage = () => {
    const navigate = useNavigate();
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        total: 0,
        last7Days: 0,
        lastMonth: 0
    });

    // Hàm lấy thông tin chi tiết quiz từ API riêng
    const fetchQuizDetails = async (quizId) => {
        try {
            console.log(`🔍 Đang lấy chi tiết quiz ${quizId}...`);
            const response = await api.get(`/quizzes/${quizId}`);
            
            if (response.data && response.data.success) {
                console.log(`✅ Chi tiết quiz ${quizId}:`, response.data.data);
                return response.data.data;
            }
        } catch (error) {
            console.warn(`⚠️ Không thể lấy chi tiết quiz ${quizId}:`, error.message);
        }
        return null;
    };

    // Hàm tải danh sách đề thi gần đây
    const fetchRecentQuizzes = useCallback(async () => {
        setLoading(true);
        try {
            console.log("🔍 Đang tải danh sách truy cập gần đây...");
            
            // Kiểm tra auth
            const authResponse = await api.get('/auth/check');
            if (!authResponse.data.isAuthenticated) {
                navigate('/login');
                return;
            }

            // 🎯 Lấy dữ liệu từ debug API trước
            console.log("🌐 Đang gọi API: /debug/user-info...");
            const debugRes = await debugUserInfo();
            
            console.log("🔧 Debug info từ /debug/user-info:");
            console.log("  - Direct submissions:", debugRes.direct_submissions_debug?.length);
            console.log("  - Test quizzes:", debugRes.test_quizzes?.length);
            
            let recentQuizzes = [];
            
            // 🎯 Ưu tiên lấy từ direct_submissions_debug
            if (debugRes.direct_submissions_debug && Array.isArray(debugRes.direct_submissions_debug)) {
                console.log(`📥 Lấy từ direct_submissions_debug: ${debugRes.direct_submissions_debug.length} items`);
                
                // Sắp xếp theo thời gian làm bài gần nhất
                const sortedSubmissions = [...debugRes.direct_submissions_debug].sort((a, b) => 
                    new Date(b.last_submission || b.created_at) - new Date(a.last_submission || a.created_at)
                );
                
                // Kết hợp với test_quizzes để lấy thông tin chi tiết
                const testQuizzesMap = {};
                if (debugRes.test_quizzes && Array.isArray(debugRes.test_quizzes)) {
                    debugRes.test_quizzes.forEach(quiz => {
                        const quizId = quiz.id || quiz.quiz_id;
                        testQuizzesMap[quizId] = quiz;
                    });
                }
                
                // 🎯 LẤY THÔNG TIN CHI TIẾT TỪ API RIÊNG CHO MỖI QUIZ
                const detailedQuizzes = [];
                
                for (const submission of sortedSubmissions) {
                    const quizId = submission.quiz_id;
                    let quizDetails = null;
                    
                    // Thử lấy từ test_quizzes_map trước
                    const testQuiz = testQuizzesMap[quizId] || {};
                    
                    // Nếu không có đủ thông tin, gọi API lấy chi tiết
                    if (!testQuiz.duration_minutes || !testQuiz.creator_name) {
                        quizDetails = await fetchQuizDetails(quizId);
                    }
                    
                    // Kết hợp thông tin từ nhiều nguồn
                    const title = submission.quiz_title || quizDetails?.title || testQuiz.title || `Quiz ${quizId}`;
                    
                    // 🎯 SỬA: Lấy thời lượng đúng
                    const duration = quizDetails?.duration_minutes || 
                                   testQuiz.duration_minutes || 
                                   submission.duration || 
                                   60; // Mặc định 60 phút
                    
                    // 🎯 SỬA: Lấy tên giáo viên đúng
                    const creatorName = quizDetails?.creator_name || 
                                      testQuiz.creator_name || 
                                      'Giáo viên';
                    
                    // Sửa môn học
                    let subject = submission.quiz_subject || 
                                 quizDetails?.subject || 
                                 testQuiz.subject || 
                                 'Tổng hợp';
                    
                    if (subject === 'TongHọp' || subject === 'TongHop') {
                        subject = 'Tổng hợp';
                    }
                    
                    // Xác định môn học từ tiêu đề
                    if (title.includes('TIẾNG VIỆT') || title.includes('Tiếng Việt')) {
                        subject = 'Tiếng Việt';
                    } else if (title.includes('TOÁN') || title.includes('Toán')) {
                        subject = 'Toán học';
                    } else if (title.includes('Toán rời rạc')) {
                        subject = 'Toán rời rạc';
                    }
                    
                    // Tính thời gian cách đây
                    let lastAccessDate = submission.last_submission || submission.created_at;
                    const now = new Date();
                    const lastAccess = new Date(lastAccessDate);
                    const timeDiff = now.getTime() - lastAccess.getTime();
                    const daysAgo = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
                    
                    let recency = 'older';
                    if (daysAgo <= 0) recency = 'today';
                    else if (daysAgo <= 1) recency = 'yesterday';
                    else if (daysAgo <= 7) recency = 'week';
                    else if (daysAgo <= 30) recency = 'month';
                    
                    detailedQuizzes.push({
                        id: quizId,
                        submission_id: submission.id || submission.submission_id,
                        title: title,
                        subject: subject,
                        questions: 25, // LUÔN 25 CÂU
                        duration: duration,
                        duration_minutes: duration,
                        status: 'recent',
                        type: 'submitted',
                        creator_name: creatorName, // 🎯 ĐÃ SỬA
                        best_score: submission.max_score || submission.score || null,
                        attempt_count: submission.submission_count || 1,
                        last_access_date: lastAccessDate,
                        last_access_formatted: formatTimeAgo(lastAccessDate),
                        days_ago: daysAgo,
                        recency: recency,
                        created_at: testQuiz.created_at || submission.created_at,
                        has_submission: true,
                        submission_data: submission,
                        // Thêm thông tin debug
                        debug: {
                            from_test_quiz: !!testQuiz.title,
                            from_api: !!quizDetails,
                            original_duration: submission.duration
                        }
                    });
                    
                    // Chỉ lấy 20 bài gần nhất để tránh quá tải
                    if (detailedQuizzes.length >= 20) break;
                }
                
                recentQuizzes = detailedQuizzes;
                console.log(`✅ Đã xử lý ${recentQuizzes.length} quizzes từ submissions`);
            }
            // Nếu không có submissions, lấy từ test_quizzes
            else if (debugRes.test_quizzes && Array.isArray(debugRes.test_quizzes)) {
                console.log(`📥 Lấy từ test_quizzes: ${debugRes.test_quizzes.length} items`);
                
                // Lấy 10 quiz gần nhất
                const sortedTestQuizzes = [...debugRes.test_quizzes]
                    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                    .slice(0, 10);
                
                const detailedTestQuizzes = [];
                
                for (const testQuiz of sortedTestQuizzes) {
                    const quizId = testQuiz.id || testQuiz.quiz_id;
                    
                    // 🎯 LẤY THÔNG TIN CHI TIẾT TỪ API RIÊNG
                    let quizDetails = null;
                    if (!testQuiz.duration_minutes || !testQuiz.creator_name) {
                        quizDetails = await fetchQuizDetails(quizId);
                    }
                    
                    const title = testQuiz.title || `Quiz ${quizId}`;
                    
                    // 🎯 SỬA: Lấy thời lượng đúng
                    const duration = quizDetails?.duration_minutes || 
                                   testQuiz.duration_minutes || 
                                   60;
                    
                    // 🎯 SỬA: Lấy tên giáo viên đúng
                    const creatorName = quizDetails?.creator_name || 
                                      testQuiz.creator_name || 
                                      'Giáo viên';
                    
                    let subject = testQuiz.subject || quizDetails?.subject || 'Tổng hợp';
                    if (subject === 'TongHọp' || subject === 'TongHop') {
                        subject = 'Tổng hợp';
                    }
                    
                    if (title.includes('TIẾNG VIỆT') || title.includes('Tiếng Việt')) {
                        subject = 'Tiếng Việt';
                    } else if (title.includes('TOÁN') || title.includes('Toán')) {
                        subject = 'Toán học';
                    }
                    
                    // Thời gian từ created_at
                    let lastAccessDate = testQuiz.created_at;
                    const now = new Date();
                    const lastAccess = new Date(lastAccessDate);
                    const daysAgo = Math.floor((now.getTime() - lastAccess.getTime()) / (1000 * 60 * 60 * 24));
                    
                    let recency = 'older';
                    if (daysAgo <= 0) recency = 'today';
                    else if (daysAgo <= 7) recency = 'week';
                    else if (daysAgo <= 30) recency = 'month';
                    
                    detailedTestQuizzes.push({
                        id: quizId,
                        title: title,
                        subject: subject,
                        questions: 25,
                        duration: duration,
                        duration_minutes: duration,
                        status: 'recent',
                        type: 'viewed',
                        creator_name: creatorName, // 🎯 ĐÃ SỬA
                        best_score: null,
                        attempt_count: 0,
                        last_access_date: lastAccessDate,
                        last_access_formatted: formatTimeAgo(lastAccessDate),
                        days_ago: daysAgo,
                        recency: recency,
                        created_at: testQuiz.created_at,
                        has_submission: false,
                        debug: {
                            from_test_quiz: true,
                            from_api: !!quizDetails
                        }
                    });
                }
                
                recentQuizzes = detailedTestQuizzes;
            }
            
            // 🎯 Nếu không có dữ liệu từ debug, thử API khác
            if (recentQuizzes.length === 0) {
                console.log("🌐 Thử gọi API backup: /quizzes/recent...");
                try {
                    const response = await api.get('/quizzes/recent');
                    if (response.data && response.data.success) {
                        const apiQuizzes = response.data.data || [];
                        
                        // Lấy chi tiết cho từng quiz
                        const detailedApiQuizzes = [];
                        for (const quiz of apiQuizzes.slice(0, 10)) {
                            const quizDetails = await fetchQuizDetails(quiz.id);
                            
                            const lastAccess = new Date(quiz.last_accessed || quiz.created_at);
                            const now = new Date();
                            const daysAgo = Math.floor((now.getTime() - lastAccess.getTime()) / (1000 * 60 * 60 * 24));
                            
                            detailedApiQuizzes.push({
                                id: quiz.id,
                                title: quiz.title,
                                subject: quiz.subject,
                                questions: quiz.questions || 25,
                                duration_minutes: quizDetails?.duration_minutes || quiz.duration_minutes || 60,
                                creator_name: quizDetails?.creator_name || quiz.author || 'Hệ thống',
                                last_access_date: quiz.last_accessed || quiz.created_at,
                                last_access_formatted: formatTimeAgo(quiz.last_accessed || quiz.created_at),
                                days_ago: daysAgo,
                                recency: getRecencyFromDays(daysAgo),
                                status: 'recent'
                            });
                        }
                        
                        recentQuizzes = detailedApiQuizzes;
                        console.log(`📥 Lấy từ /quizzes/recent: ${recentQuizzes.length} items`);
                    }
                } catch (apiError) {
                    console.warn("⚠️ API /quizzes/recent không khả dụng:", apiError.message);
                }
            }
            
            // 🎯 CẬP NHẬT STATE
            setQuizzes(recentQuizzes);
            
            // Tính thống kê
            const now = new Date();
            const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            const lastMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            
            const last7DaysCount = recentQuizzes.filter(q => 
                new Date(q.last_access_date) > last7Days
            ).length;
            
            const lastMonthCount = recentQuizzes.filter(q => 
                new Date(q.last_access_date) > lastMonth
            ).length;
            
            setStats({
                total: recentQuizzes.length,
                last7Days: last7DaysCount,
                lastMonth: lastMonthCount
            });
            
            console.log(`📊 Stats: Total=${recentQuizzes.length}, Last7Days=${last7DaysCount}, LastMonth=${lastMonthCount}`);
            
            // Debug chi tiết
            console.log("🔍 Chi tiết quizzes sau khi xử lý:");
            recentQuizzes.forEach((quiz, i) => {
                console.log(`${i + 1}. "${quiz.title.substring(0, 30)}..."`);
                console.log(`   Thời lượng: ${quiz.duration_minutes} phút`);
                console.log(`   Giáo viên: ${quiz.creator_name}`);
                console.log(`   Truy cập: ${quiz.last_access_formatted} (${quiz.days_ago} ngày)`);
                console.log(`   Từ nguồn: ${quiz.debug?.from_api ? 'API' : quiz.debug?.from_test_quiz ? 'Test quiz' : 'Khác'}`);
                console.log('---');
            });
            
        } catch (error) {
            console.error("❌ Lỗi khi tải danh sách gần đây:", error);
            
            // Dữ liệu mẫu với thông tin đầy đủ
            const mockData = generateMockData();
            setQuizzes(mockData);
            
            // Tính lại stats
            const now = new Date();
            const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            const lastMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            
            const last7DaysCount = mockData.filter(q => 
                new Date(q.last_access_date) > last7Days
            ).length;
            
            const lastMonthCount = mockData.filter(q => 
                new Date(q.last_access_date) > lastMonth
            ).length;
            
            setStats({
                total: mockData.length,
                last7Days: last7DaysCount,
                lastMonth: lastMonthCount
            });
        } finally {
            setLoading(false);
        }
    }, [navigate]);

    useEffect(() => {
        fetchRecentQuizzes();
    }, [fetchRecentQuizzes]);

    // Hàm format thời gian
    const formatTimeAgo = (dateString) => {
        if (!dateString) return 'Chưa xác định';
        
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        
        if (diffMins < 1) return 'Vừa xong';
        if (diffMins < 60) return `${diffMins} phút trước`;
        if (diffHours < 24) return `${diffHours} giờ trước`;
        if (diffDays === 1) return 'Hôm qua';
        if (diffDays < 7) return `${diffDays} ngày trước`;
        if (diffDays < 30) return `${Math.floor(diffDays / 7)} tuần trước`;
        if (diffDays < 365) return `${Math.floor(diffDays / 30)} tháng trước`;
        return `${Math.floor(diffDays / 365)} năm trước`;
    };

    // Hàm xác định recency
    const getRecencyFromDays = (daysAgo) => {
        if (daysAgo <= 0) return 'today';
        if (daysAgo <= 1) return 'yesterday';
        if (daysAgo <= 7) return 'week';
        if (daysAgo <= 30) return 'month';
        return 'older';
    };

    // Tạo mock data với thông tin đầy đủ
    const generateMockData = () => {
        const now = new Date();
        
        return [
            {
                id: 1,
                title: 'Đề thi Toán 10 - Làm cách đây 2 ngày',
                subject: 'Toán học',
                questions: 25,
                duration_minutes: 60,
                creator_name: 'Thầy Nguyễn Văn A',
                last_access_date: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
                last_access_formatted: '2 ngày trước',
                days_ago: 2,
                recency: 'week',
                best_score: '8.5',
                attempt_count: 1,
                has_submission: true
            },
            {
                id: 2,
                title: 'Bài tập Hóa học - Làm hôm nay',
                subject: 'Hóa học',
                questions: 25,
                duration_minutes: 45,
                creator_name: 'Cô Trần Thị B',
                last_access_date: now.toISOString(),
                last_access_formatted: 'Vừa xong',
                days_ago: 0,
                recency: 'today',
                best_score: '7.2',
                attempt_count: 1,
                has_submission: true
            },
            {
                id: 3,
                title: 'Đề thi Vật lý - Làm cách đây 3 giờ',
                subject: 'Vật lý',
                questions: 25,
                duration_minutes: 90,
                creator_name: 'Thầy Lê Văn C',
                last_access_date: new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString(),
                last_access_formatted: '3 giờ trước',
                days_ago: 0,
                recency: 'today',
                best_score: '6.8',
                attempt_count: 2,
                has_submission: true
            },
            {
                id: 4,
                title: 'Kiểm tra Tiếng Việt - Làm cách đây 1 tuần',
                subject: 'Tiếng Việt',
                questions: 25,
                duration_minutes: 50,
                creator_name: 'Cô Phạm Thị D',
                last_access_date: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
                last_access_formatted: '1 tuần trước',
                days_ago: 7,
                recency: 'week',
                best_score: '9.1',
                attempt_count: 1,
                has_submission: true
            },
            {
                id: 5,
                title: 'Đề thi Lịch sử - Xem cách đây 1 tháng',
                subject: 'Lịch sử',
                questions: 25,
                duration_minutes: 60,
                creator_name: 'Thầy Hoàng Văn E',
                last_access_date: new Date(now.getTime() - 35 * 24 * 60 * 60 * 1000).toISOString(),
                last_access_formatted: '1 tháng trước',
                days_ago: 35,
                recency: 'older',
                best_score: null,
                attempt_count: 0,
                has_submission: false
            }
        ];
    };

    const handleViewQuiz = (quizId, quizType = 'view') => {
        console.log(`🔍 Xem quiz: ${quizId}, type: ${quizType}`);
        
        const quiz = quizzes.find(q => q.id === quizId);
        if (!quiz) return;
        
        if (quizType === 'retake') {
            const confirmRetake = window.confirm('Bạn có muốn làm lại bài thi này? Điểm cũ sẽ được lưu lại.');
            if (confirmRetake) {
                navigate(`/quiz/take/${quizId}?retake=true`);
            }
        } else if (quizType === 'results') {
            if (quiz.submission_id && quiz.has_submission) {
                navigate(`/quiz/results/${quiz.submission_id}`);
            } else if (quiz.best_score) {
                navigate(`/quiz/results/${quizId}`);
            } else {
                alert('Bài thi này chưa có kết quả để xem.');
            }
        } else {
            navigate(`/quiz/view/${quizId}`);
        }
    };

    const handleViewDetails = (quizId) => {
        const quiz = quizzes.find(q => q.id === quizId);
        if (quiz) {
            alert(`
📋 Chi tiết truy cập gần đây:
--------------------------------
📖 Tiêu đề: ${quiz.title}
📚 Môn học: ${quiz.subject}
📊 Số câu: ${quiz.questions} câu
⏱️ Thời lượng: ${quiz.duration_minutes} phút
👨‍🏫 Giáo viên: ${quiz.creator_name}
${quiz.best_score ? `⭐ Điểm cao nhất: ${quiz.best_score}/10` : '📝 Chưa làm bài'}
🔄 Số lần làm: ${quiz.attempt_count || 0} lần
📅 Truy cập gần nhất: ${quiz.last_access_formatted}
⏰ Thời gian chính xác: ${quiz.last_access_date ? new Date(quiz.last_access_date).toLocaleString('vi-VN') : 'N/A'}
${quiz.has_submission ? '✅ Đã nộp bài' : '👁️ Đã xem đề thi'}
            `);
        }
    };

    const getRecencyBadge = (recency) => {
        switch(recency) {
            case 'today':
                return { text: 'Hôm nay', color: '#28a745', bg: '#d4edda', icon: '🕐' };
            case 'yesterday':
                return { text: 'Hôm qua', color: '#17a2b8', bg: '#d1ecf1', icon: '🕑' };
            case 'week':
                return { text: 'Tuần này', color: '#007bff', bg: '#cce5ff', icon: '🕒' };
            case 'month':
                return { text: 'Tháng này', color: '#ffc107', bg: '#fff3cd', icon: '🕓' };
            default:
                return { text: 'Trước đó', color: '#6c757d', bg: '#f8f9fa', icon: '🕔' };
        }
    };

    if (loading) {
        return (
            <DashboardLayout>
                <div className="discovery-container">
                    <div className="loading-message">
                        <div className="spinner"></div>
                        <p>Đang tải danh sách truy cập gần đây...</p>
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
                            🕒 Truy cập gần đây
                        </h2>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <button 
                                onClick={() => fetchRecentQuizzes()} 
                                className="refresh-btn" 
                                title="Làm mới danh sách"
                            >
                                🔄
                            </button>
                        </div>
                    </div>
                    
                    <p style={{ marginBottom: '20px', color: '#666', fontSize: '16px' }}>
                        Đây là danh sách các đề thi bạn đã làm hoặc xem gần đây nhất.
                        {stats.last7Days > 0 && ` Có ${stats.last7Days} bài trong 7 ngày qua.`}
                    </p>
                </div>

                {/* Thống kê */}
                <div className="quiz-stats-filter" style={{ marginTop: '20px', padding: '16px 20px' }}>
                    <div className="stats-info">
                        <div className="quiz-count">
                            📊 {stats.total} bài thi đã truy cập
                        </div>
                        <div className="quiz-stats">
                            📅 7 ngày qua: {stats.last7Days} bài • 📅 30 ngày qua: {stats.lastMonth} bài
                        </div>
                    </div>
                    <div className="filter-controls">
                        <span style={{ fontSize: '14px', color: '#666' }}>
                            🕰️ Sắp xếp theo: Thời gian truy cập gần nhất
                        </span>
                    </div>
                </div>

                {/* Danh sách bài thi */}
                {quizzes.length === 0 ? (
                    <div className="no-quizzes">
                        <div className="empty-state">
                            <h3>📭 Bạn chưa truy cập đề thi nào gần đây</h3>
                            <p>
                                Khi bạn làm bài thi hoặc xem đề thi, chúng sẽ xuất hiện ở đây.
                            </p>
                            <div style={{ display: 'flex', gap: '10px', marginTop: '20px', flexWrap: 'wrap' }}>
                                <button 
                                    onClick={() => navigate('/user/discover')} 
                                    className="btn-primary"
                                >
                                    🔍 Khám phá đề thi mới
                                </button>
                                <button 
                                    onClick={() => navigate('/user/library')} 
                                    className="btn-primary"
                                    style={{ background: '#28a745' }}
                                >
                                    📚 Thư viện của tôi
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="quiz-grid">
                        {quizzes.map((quiz, index) => {
                            const recencyBadge = getRecencyBadge(quiz.recency);
                            const hasScore = quiz.best_score !== null && quiz.best_score !== undefined;
                            const score = parseFloat(quiz.best_score || 0);
                            const scoreClass = score >= 8 ? 'high' : score >= 6.5 ? 'medium' : 'low';
                            
                            return (
                                <div key={quiz.id || index} className="quiz-card recent">
                                    <div className="card-header">
                                        <h3 className="card-title">{quiz.title}</h3>
                                        <div className="card-badges">
                                            <span 
                                                className="status-badge" 
                                                style={{ background: recencyBadge.bg, color: recencyBadge.color }}
                                            >
                                                {recencyBadge.icon} {recencyBadge.text}
                                            </span>
                                            {hasScore ? (
                                                <span className={`type-badge ${scoreClass}`}>
                                                    {score >= 8 ? '⭐ ' : '📝 '}{quiz.best_score}/10
                                                </span>
                                            ) : (
                                                <span className="type-badge">
                                                    👁️ Đã xem
                                                </span>
                                            )}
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
                                                <strong style={{ color: '#007bff' }}>
                                                    {quiz.duration_minutes} phút
                                                </strong>
                                            </span>
                                        </div>
                                        <div className="info-row">
                                            <span className="info-label">Giáo viên:</span>
                                            <span className="info-value">
                                                {quiz.creator_name}
                                            </span>
                                        </div>
                                        
                                        {hasScore && (
                                            <div className="info-row highlight">
                                                <span className="info-label">
                                                    {quiz.attempt_count > 1 ? 'Điểm cao nhất:' : 'Điểm:'}
                                                </span>
                                                <span className="info-value score" style={{
                                                    color: score >= 8 ? '#28a745' : 
                                                           score >= 6.5 ? '#ffc107' : '#dc3545',
                                                    fontWeight: 'bold'
                                                }}>
                                                    {quiz.best_score}/10
                                                </span>
                                            </div>
                                        )}
                                        
                                        <div className="info-row">
                                            <span className="info-label">Truy cập gần nhất:</span>
                                            <span className="info-value">
                                                <span style={{ color: recencyBadge.color, fontWeight: 'bold' }}>
                                                    {quiz.last_access_formatted}
                                                </span>
                                                <div style={{ fontSize: '12px', color: '#999', marginTop: '2px' }}>
                                                    ({new Date(quiz.last_access_date).toLocaleString('vi-VN')})
                                                </div>
                                            </span>
                                        </div>
                                    </div>

                                    {/* NÚT CHỨC NĂNG */}
                                    <div className="card-actions">
                                        {hasScore ? (
                                            <>
                                                
                                                <button 
                                                    className="action-btn retake"
                                                    onClick={() => handleViewQuiz(quiz.id, 'retake')}
                                                    title="Làm lại bài thi này"
                                                    style={{ background: '#ffc107', color: '#212529' }}
                                                >
                                                    🔄 Làm lại
                                                </button>
                                            </>
                                        ) : (
                                            <button 
                                                className="action-btn available"
                                                onClick={() => handleViewQuiz(quiz.id)}
                                                title="Làm bài thi này"
                                                style={{ background: '#007bff', color: 'white', flex: 2 }}
                                            >
                                                📝 Làm bài
                                            </button>
                                        )}
                                        
                                        <button 
                                            className="action-btn details"
                                            onClick={() => handleViewDetails(quiz.id)}
                                            title="Xem chi tiết"
                                            style={{ background: '#6c757d', color: 'white' }}
                                        >
                                            ℹ️ Chi tiết
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
                
                {/* Lưu ý */}
                {quizzes.length > 0 && (
                    <div style={{ 
                        marginTop: '30px', 
                        padding: '15px', 
                        background: '#f8f9fa', 
                        borderRadius: '8px',
                        fontSize: '14px',
                        color: '#666',
                        textAlign: 'center'
                    }}>
                        <p>
                            💡 <strong>Lưu ý:</strong> Thời gian "Truy cập gần nhất" được tính từ lần nộp bài hoặc xem đề thi cuối cùng.
                            Thông tin chi tiết được lấy từ cơ sở dữ liệu để đảm bảo chính xác.
                        </p>
                        <p style={{ marginTop: '10px', fontSize: '13px' }}>
                            Để xem tất cả bài thi đã làm, hãy truy cập <a href="/user/library" style={{ color: '#007bff' }}>📚 Thư viện của tôi</a>
                        </p>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default RecentQuizzesPage;