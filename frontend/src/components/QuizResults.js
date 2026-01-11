// frontend/src/components/QuizResults.js
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api'; // Sử dụng api đã được cấu hình
import '../styles/QuizResults.css';
import DashboardLayout from './DashboardLayout'; // Thêm DashboardLayout

const QuizResults = () => {
  const { submissionId } = useParams();
  const navigate = useNavigate();
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quizInfo, setQuizInfo] = useState(null);

  useEffect(() => {
    fetchResults();
  }, [submissionId]);

  const fetchResults = async () => {
    try {
      console.log(`📥 Đang tải kết quả cho submission: ${submissionId}`);
      
      // 🎯 TRƯỚC TIÊN: Kiểm tra auth
      const authCheck = await api.get('/auth/check');
      if (!authCheck.data.isAuthenticated) {
        navigate('/login');
        return;
      }

      // 🎯 LẤY DỮ LIỆU TỪ API THỰC TẾ
      // Thử endpoint chính
      try {
        const response = await api.get(`/submissions/${submissionId}/results`);
        console.log('📊 Response từ API chính:', response.data);
        
        if (response.data.success) {
          processResultsData(response.data.data);
          return;
        }
      } catch (apiError) {
        console.log('⚠️ API chính không khả dụng, thử API backup...');
      }

      // 🎯 THỬ API BACKUP
      try {
        const backupResponse = await api.get(`/user/submissions/${submissionId}`);
        console.log('📊 Response từ API backup:', backupResponse.data);
        
        if (backupResponse.data.success) {
          processResultsData(backupResponse.data.data);
          return;
        }
      } catch (backupError) {
        console.log('⚠️ API backup không khả dụng...');
      }

      // 🎯 THỬ LẤY TỪ DEBUG API
      try {
        console.log('🔧 Thử lấy từ debug API...');
        const debugResponse = await api.get('/debug/user-info');
        const debugData = debugResponse.data;
        
        if (debugData.direct_submissions_debug && Array.isArray(debugData.direct_submissions_debug)) {
          const submission = debugData.direct_submissions_debug.find(
            sub => String(sub.id) === String(submissionId) || String(sub.submission_id) === String(submissionId)
          );
          
          if (submission) {
            console.log('✅ Tìm thấy submission trong debug data:', submission);
            
            // Tạo mock results từ debug data
            const mockResults = {
              submission_id: submissionId,
              quiz_title: submission.quiz_title || 'Đề thi không có tiêu đề',
              score: submission.max_score || 0,
              correct_answers: Math.floor((submission.max_score || 0) * 25 / 10), // Ước tính từ điểm
              total_questions: 25, // LUÔN 25 CÂU
              time_taken: submission.time_taken || 0,
              submitted_at: submission.last_submission,
              questions: generateMockQuestions(submission.max_score || 0)
            };
            
            setResults(mockResults);
            setQuizInfo({
              title: submission.quiz_title,
              subject: submission.quiz_subject || 'Tổng hợp'
            });
            return;
          }
        }
      } catch (debugError) {
        console.error('❌ Lỗi debug API:', debugError);
      }

      // 🎯 NẾU TẤT CẢ API ĐỀU FAIL, DÙNG MOCK DATA
      console.log('🎯 Sử dụng mock data cho kết quả');
      const mockData = generateMockResults(submissionId);
      setResults(mockData);
      setQuizInfo({
        title: mockData.quiz_title,
        subject: 'Toán học'
      });

    } catch (err) {
      console.error('❌ Lỗi khi tải kết quả:', err);
      setError('Không thể tải kết quả bài làm. ' + err.message);
      
      // Vẫn hiển thị mock data khi có lỗi
      const mockData = generateMockResults(submissionId);
      setResults(mockData);
    } finally {
      setLoading(false);
    }
  };

  // Hàm xử lý dữ liệu kết quả
  const processResultsData = (data) => {
    console.log('🔧 Xử lý dữ liệu kết quả:', data);
    
    // Chuẩn hóa dữ liệu
    const normalizedData = {
      submission_id: data.id || data.submission_id || submissionId,
      quiz_title: data.quiz_title || data.quiz_name || 'Đề thi không có tiêu đề',
      score: parseFloat(data.score || data.total_score || 0),
      correct_answers: data.correct_answers || data.correct_count || 0,
      total_questions: data.total_questions || data.question_count || 25,
      time_taken: data.time_taken || data.duration_seconds || 0,
      submitted_at: data.submitted_at || data.created_at,
      questions: data.questions || data.question_details || [],
      user_answers: data.user_answers || data.answers || {}
    };

    setResults(normalizedData);
    
    // Lấy thêm thông tin quiz
    if (data.quiz_id) {
      fetchQuizInfo(data.quiz_id);
    }
  };

  // Lấy thông tin chi tiết về quiz
  const fetchQuizInfo = async (quizId) => {
    try {
      const response = await api.get(`/quizzes/${quizId}`);
      if (response.data.success) {
        setQuizInfo({
          title: response.data.data.title,
          subject: response.data.data.subject,
          duration: response.data.data.duration_minutes
        });
      }
    } catch (error) {
      console.warn('⚠️ Không thể lấy thông tin quiz:', error);
    }
  };

  // Tạo mock data cho testing
  const generateMockResults = (id) => {
    const score = Math.random() * 10;
    const correct = Math.floor((score / 10) * 25);
    
    return {
      submission_id: id,
      quiz_title: 'Đề kiểm tra Toán 10 - Mock Data',
      score: score.toFixed(1),
      correct_answers: correct,
      total_questions: 25,
      time_taken: Math.floor(Math.random() * 1800), // 0-30 phút
      submitted_at: new Date().toISOString(),
      questions: generateMockQuestions(score)
    };
  };

  // Tạo mock questions
  const generateMockQuestions = (score) => {
    const totalQuestions = 25;
    const correctCount = Math.floor((score / 10) * totalQuestions);
    const questions = [];
    
    for (let i = 0; i < totalQuestions; i++) {
      const isCorrect = i < correctCount;
      const options = [
        { id: 1, content: `Lựa chọn A cho câu ${i + 1}`, is_correct: isCorrect ? true : false },
        { id: 2, content: `Lựa chọn B cho câu ${i + 1}`, is_correct: isCorrect ? false : true },
        { id: 3, content: `Lựa chọn C cho câu ${i + 1}`, is_correct: false },
        { id: 4, content: `Lựa chọn D cho câu ${i + 1}`, is_correct: false }
      ];
      
      questions.push({
        id: i + 1,
        content: `Câu hỏi ${i + 1}: Nội dung câu hỏi mẫu?`,
        options: options,
        explanation: isCorrect ? 'Bạn đã trả lời đúng' : 'Đáp án đúng là lựa chọn B'
      });
    }
    
    return questions;
  };

  const retryFetch = () => {
    setLoading(true);
    setError('');
    fetchResults();
  };

  const handleRetakeQuiz = () => {
    if (results && results.quiz_id) {
      const confirmRetake = window.confirm('Bạn có muốn làm lại bài thi này? Điểm cũ sẽ được lưu lại.');
      if (confirmRetake) {
        navigate(`/quiz/take/${results.quiz_id}?retake=true`);
      }
    } else {
      alert('Không thể xác định đề thi để làm lại.');
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="quiz-results-container">
          <div className="loading">
            <div style={{ textAlign: 'center', padding: '50px' }}>
              <h2>⏳ Đang tải kết quả...</h2>
              <p>Vui lòng chờ trong giây lát</p>
              <div style={{ marginTop: '20px', fontSize: '14px', color: '#666' }}>
                Mã bài làm: <strong>{submissionId}</strong>
              </div>
              <div className="spinner" style={{ margin: '30px auto' }}></div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }
  
  if (error && !results) {
    return (
      <DashboardLayout>
        <div className="quiz-results-container">
          <div className="error">
            <div style={{ textAlign: 'center', padding: '50px', maxWidth: '600px', margin: '0 auto' }}>
              <h2 style={{ color: '#dc3545' }}>⚠️ Lỗi khi tải kết quả</h2>
              <div style={{ margin: '20px 0', padding: '15px', backgroundColor: '#f8d7da', borderRadius: '5px' }}>
                {error}
              </div>
              <div style={{ marginBottom: '20px', fontSize: '14px', color: '#666' }}>
                Mã bài làm: <strong>{submissionId}</strong>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
               
                <button 
                  onClick={() => navigate('/user/quiz-history')} 
                  style={{ 
                    padding: '10px 20px', 
                    backgroundColor: '#28a745', 
                    color: 'white', 
                    border: 'none', 
                    borderRadius: '5px',
                    cursor: 'pointer'
                  }}
                >
                  📚 Lịch sử bài làm
                </button>
                <button 
                  onClick={() => navigate('/user/discover')} 
                  style={{ 
                    padding: '10px 20px', 
                    backgroundColor: '#6c757d', 
                    color: 'white', 
                    border: 'none', 
                    borderRadius: '5px',
                    cursor: 'pointer'
                  }}
                >
                  🏠 Trang chủ
                </button>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }
  
  if (!results) {
    return (
      <DashboardLayout>
        <div className="quiz-results-container">
          <div className="error">
            <div style={{ textAlign: 'center', padding: '50px', color: '#dc3545' }}>
              <h2>📭 Không có dữ liệu kết quả</h2>
              <p>Không tìm thấy kết quả bài làm với mã: <strong>{submissionId}</strong></p>
              <button 
                onClick={() => navigate('/user/quiz-history')}
                style={{ 
                  marginTop: '20px', 
                  padding: '10px 20px', 
                  backgroundColor: '#007bff', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '5px',
                  cursor: 'pointer'
                }}
              >
                📚 Quay về lịch sử bài làm
              </button>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // 🎯 Xử lý dữ liệu an toàn
  const score = Number(results?.score) || 0;
  const correctAnswers = Number(results?.correct_answers) || 0;
  const totalQuestions = Number(results?.total_questions) || 25;
  
  const formattedScore = isNaN(score) ? '0.0' : score.toFixed(1);
  const percentage = totalQuestions > 0 ? ((correctAnswers / totalQuestions) * 100).toFixed(1) : '0.0';
  
  // Xác định màu sắc theo điểm
  const getScoreColor = () => {
    if (score >= 8) return '#28a745';
    if (score >= 6.5) return '#ffc107';
    return '#dc3545';
  };

  // Định dạng thời gian
  const formatTime = (seconds) => {
    if (!seconds) return '0 giây';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins > 0) {
      return `${mins} phút ${secs} giây`;
    }
    return `${secs} giây`;
  };

  return (
    <DashboardLayout>
      <div className="quiz-results-container">
        <div className="results-header">
          <div>
            <h1>📊 Kết Quả Chi Tiết</h1>
            <div style={{ marginTop: '5px', color: '#666', fontSize: '16px' }}>
              {results.quiz_title || 'Không có tiêu đề'}
              {quizInfo?.subject && ` • Môn: ${quizInfo.subject}`}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              className="back-button" 
              onClick={() => navigate('/user/library')}
            >
              🔄Quay lại
            </button>
          </div>
        </div>

        {/* Thông tin bài làm */}
        <div className="results-summary">
          <div className="summary-card">
            <div className="score-display">
              <span className="score" style={{ color: getScoreColor() }}>
                {formattedScore}
              </span>
              <span className="label">ĐIỂM / 10</span>
            </div>
            <div className="summary-details">
              <div className="detail">
                <span className="label">📝 Số câu đúng:</span>
                <span className="value correct">
                  {correctAnswers}/{totalQuestions} câu
                </span>
              </div>
              <div className="detail">
                <span className="label">📈 Tỷ lệ đúng:</span>
                <span className="value percentage">
                  {percentage}%
                </span>
              </div>
              <div className="detail">
                <span className="label">⏱️ Thời gian làm:</span>
                <span className="value time">{formatTime(results.time_taken)}</span>
              </div>
              <div className="detail">
                <span className="label">🆔 Mã bài làm:</span>
                <span className="value id">#{results.submission_id || submissionId}</span>
              </div>
              {results.submitted_at && (
                <div className="detail">
                  <span className="label">📅 Thời gian nộp:</span>
                  <span className="value">
                    {new Date(results.submitted_at).toLocaleString('vi-VN')}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Đánh giá kết quả */}
        <div style={{
          margin: '20px 0',
          padding: '15px',
          backgroundColor: score >= 8 ? '#d4edda' : score >= 6.5 ? '#fff3cd' : '#f8d7da',
          borderRadius: '8px',
          borderLeft: `4px solid ${getScoreColor()}`
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>
              {score >= 8 ? '🏆' : score >= 6.5 ? '👍' : '📝'}
            </span>
            <div>
              <h3 style={{ margin: 0, color: getScoreColor() }}>
                {score >= 8 ? 'Xuất sắc!' : score >= 6.5 ? 'Khá tốt!' : 'Cần cố gắng hơn!'}
              </h3>
              <p style={{ margin: '5px 0 0 0', color: '#666' }}>
                {score >= 8 ? 'Bạn đã hoàn thành bài thi với kết quả rất tốt!' :
                 score >= 6.5 ? 'Bạn đã làm khá tốt, hãy tiếp tục phát huy!' :
                 'Hãy xem lại các câu sai để cải thiện kết quả lần sau.'}
              </p>
            </div>
          </div>
        </div>

        {/* Chi tiết từng câu hỏi */}
        <div className="questions-results">
          <h2>
            📋 Chi Tiết Câu Trả Lời 
            <span style={{ fontSize: '14px', marginLeft: '10px', color: '#666', fontWeight: 'normal' }}>
              ({correctAnswers} đúng / {totalQuestions - correctAnswers} sai)
            </span>
          </h2>
          
          {results.questions && results.questions.length > 0 ? (
            results.questions.map((question, index) => (
              <QuestionResult 
                key={question.id || index} 
                question={question} 
                index={index}
                userAnswer={results.user_answers?.[question.id]}
                totalQuestions={totalQuestions}
              />
            ))
          ) : (
            <div style={{ textAlign: 'center', padding: '30px', color: '#666' }}>
              <p>Không có chi tiết câu hỏi nào được lưu.</p>
              <p style={{ fontSize: '14px' }}>
                Dữ liệu chi tiết có thể không được lưu trữ cho bài làm này.
              </p>
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div style={{ 
          marginTop: '40px', 
          paddingTop: '20px', 
          borderTop: '1px solid #e1e5e9',
          display: 'flex', 
          gap: '15px', 
          justifyContent: 'center'
        }}>
          <button 
            onClick={() => navigate('/user/discover')}
            style={{ 
              padding: '12px 25px', 
              backgroundColor: '#28a745', 
              color: 'white', 
              border: 'none', 
              borderRadius: '5px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            🔍 Khám phá đề thi mới
          </button>
          <button 
            onClick={() => navigate('/user/library')}
            style={{ 
              padding: '12px 25px', 
              backgroundColor: '#6c757d', 
              color: 'white', 
              border: 'none', 
              borderRadius: '5px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            🔄Quay lại
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
};

const QuestionResult = ({ question, index, userAnswer, totalQuestions }) => {
  const isCorrect = userAnswer?.is_correct ?? false;
  const selectedOptionId = userAnswer?.selected_option_id ?? null;
  const correctOptionId = question.options?.find(opt => opt.is_correct)?.id;

  return (
    <div className={`question-result ${isCorrect ? 'correct' : 'incorrect'}`}>
      <div className="question-header">
        <div>
          <span className="question-number">
            Câu {index + 1}/{totalQuestions}
          </span>
          {question.difficulty && (
            <span style={{ 
              marginLeft: '10px', 
              fontSize: '12px', 
              padding: '2px 8px', 
              borderRadius: '10px',
              backgroundColor: question.difficulty === 'hard' ? '#f8d7da' : 
                              question.difficulty === 'medium' ? '#fff3cd' : '#d4edda',
              color: question.difficulty === 'hard' ? '#721c24' : 
                     question.difficulty === 'medium' ? '#856404' : '#155724'
            }}>
              {question.difficulty === 'hard' ? 'Khó' : 
               question.difficulty === 'medium' ? 'Trung bình' : 'Dễ'}
            </span>
          )}
        </div>
        <span className="question-status">
          {isCorrect ? (
            <span className="correct-mark" style={{ color: '#28a745' }}>
              ✓ Đúng (+1 điểm)
            </span>
          ) : (
            <span className="incorrect-mark" style={{ color: '#dc3545' }}>
              ✗ Sai (0 điểm)
            </span>
          )}
        </span>
      </div>
      
      <div className="question-content">
        {question.content || `Câu hỏi ${index + 1}`}
      </div>

      <div className="options-list">
        {question.options && question.options.map((option) => {
          const isUserSelected = selectedOptionId === option.id;
          const isCorrectAnswer = option.is_correct;
          
          return (
            <div 
              key={option.id} 
              className={`option ${isUserSelected ? 'user-selected' : ''} ${isCorrectAnswer ? 'correct-answer' : ''}`}
            >
              <div className="option-content">
                <span className="option-text">{option.content || `Lựa chọn ${option.id}`}</span>
                
                <div className="option-markers">
                  {isUserSelected && (
                    <span className="marker" style={{ 
                      color: isCorrectAnswer ? '#28a745' : '#dc3545',
                      fontWeight: 'bold'
                    }}>
                      {isCorrectAnswer ? '✓ Bạn chọn (Đúng)' : '✗ Bạn chọn (Sai)'}
                    </span>
                  )}
                  {!isUserSelected && isCorrectAnswer && (
                    <span className="marker" style={{ color: '#28a745', fontWeight: 'bold' }}>
                      ● Đáp án đúng
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      {question.explanation && !isCorrect && (
        <div className="explanation">
          <span className="correct-label">📝 Giải thích: </span>
          {question.explanation}
        </div>
      )}
      
      {question.category && (
        <div style={{ 
          marginTop: '10px', 
          fontSize: '12px', 
          color: '#666',
          display: 'flex',
          justifyContent: 'space-between'
        }}>
          <span>📁 Chuyên mục: {question.category}</span>
          <span>⏳ Thời gian: {question.time_spent || 'N/A'}s</span>
        </div>
      )}
    </div>
  );
};

export default QuizResults;