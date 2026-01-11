// frontend/src/components/UserResults.js - HOÀN THIỆN VỚI DỮ LIỆU THỰC

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
    faCube, 
    faCalendarAlt, 
    faChevronLeft, 
    faChevronRight, 
    faAngleDoubleLeft, 
    faAngleDoubleRight,
    faEye,
    faChartLine,
    faSyncAlt,
    faFilter,
    faSort,
    faSortUp,
    faSortDown,
    faRedo,
    faInfoCircle
} from '@fortawesome/free-solid-svg-icons';
import { getUserResults, getResultsStatistics } from '../api';
import '../styles/UserResults.css';

const UserResults = () => {
    // State quản lý
    const [activeTab, setActiveTab] = useState('all'); 
    const [filters, setFilters] = useState({
        startDate: '',
        endDate: '',
        subject: '',
        sortBy: 'submitted_at',
        sortOrder: 'desc'
    });
    const [results, setResults] = useState([]);
    const [statistics, setStatistics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showFilters, setShowFilters] = useState(false);
    
    // State phân trang
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        itemsPerPage: 10
    });

    const navigate = useNavigate();

    const tabs = [
        { key: 'all', name: 'Tất cả', icon: faCube },
        { key: 'practice', name: 'Ôn thi', icon: faCube },
        { key: 'mock', name: 'Thi thử', icon: faCube },
        { key: 'test', name: 'Bài kiểm tra', icon: faCube },
        { key: 'exam', name: 'Kỳ thi', icon: faCube },
    ];

    const subjects = ['Toán', 'Văn', 'Anh', 'Lý', 'Hóa', 'Sinh', 'Sử', 'Địa', 'GDCD'];

    // Hàm fetch dữ liệu
    const fetchResults = async (page = 1) => {
        try {
            setLoading(true);
            setError(null);
            
            const data = await getUserResults(activeTab === 'all' ? 'all' : activeTab, {
                ...filters,
                page: page,
                limit: pagination.itemsPerPage
            });
            
            setResults(data.data || []);
            setPagination(prev => ({
                ...prev,
                currentPage: page,
                totalItems: data.count || 0,
                totalPages: data.pagination?.total_pages || 1
            }));
            
        } catch (err) {
            console.error('Lỗi khi lấy kết quả thi:', err);
            setError('Không thể tải dữ liệu kết quả thi. Vui lòng thử lại sau.');
            setResults([]);
        } finally {
            setLoading(false);
        }
    };

    // Hàm fetch thống kê
    const fetchStatistics = async () => {
        try {
            const data = await getResultsStatistics();
            setStatistics(data.data);
        } catch (err) {
            console.error('Lỗi khi lấy thống kê:', err);
        }
    };

    // Xử lý khi tab thay đổi
    const handleTabChange = (tabKey) => {
        setActiveTab(tabKey);
        setPagination(prev => ({ ...prev, currentPage: 1 }));
    };

    // Xử lý filter
    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const applyFilters = () => {
        setPagination(prev => ({ ...prev, currentPage: 1 }));
    };

    const resetFilters = () => {
        setFilters({
            startDate: '',
            endDate: '',
            subject: '',
            sortBy: 'submitted_at',
            sortOrder: 'desc'
        });
        setPagination(prev => ({ ...prev, currentPage: 1 }));
    };

    // 🎯 Xem kết quả chi tiết bài làm (giống QuizDiscovery)
    const handleViewResults = async (quizId, submissionId = null) => {
        try {
            console.log(`🔍 Đang tìm bài làm gần nhất cho quiz: ${quizId}`);
            
            if (submissionId) {
                // Nếu đã có submissionId, chuyển trực tiếp
                console.log(`✅ Đã có submission: ${submissionId}`);
                navigate(`/quiz/results/${submissionId}`);
            } else {
                // Nếu không có submissionId, tìm bài làm gần nhất
                // Giả sử bạn có API để lấy submission gần nhất
                // navigate(`/quiz/results/quiz/${quizId}/latest`);
                alert('Vui lòng nhấn nút "Xem lại" để xem chi tiết bài làm');
            }
        } catch (error) {
            console.error('❌ Lỗi khi lấy kết quả bài làm:', error);
            alert('Có lỗi xảy ra khi tải kết quả bài làm.');
        }
    };

    // 🎯 Xem lại bài thi (đi đến trang review chi tiết)
    const handleReviewQuiz = async (submissionId) => {
        try {
            console.log(`🔍 Xem lại submission: ${submissionId}`);
            // Chuyển đến trang xem kết quả chi tiết bài làm
            navigate(`/quiz/results/${submissionId}`);
        } catch (err) {
            console.error('❌ Lỗi khi xem lại bài thi:', err);
            alert('Không thể mở bài thi để xem lại');
        }
    };

    // 🎯 Làm lại bài thi (giống QuizDiscovery)
    const handleRetakeQuiz = async (quizId) => {
        try {
            console.log(`🔄 Làm lại quiz: ${quizId}`);
            const confirmRetake = window.confirm('Bạn có chắc chắn muốn làm lại bài thi này? Điểm cũ sẽ được lưu lại.');
            if (confirmRetake) {
                // Chuyển đến trang làm bài thi mới với param retake=true
                navigate(`/quiz/take/${quizId}?retake=true`);
            }
        } catch (err) {
            console.error('❌ Lỗi khi mở bài thi để làm lại:', err);
            alert('Không thể mở bài thi để làm lại');
        }
    };

    // 🎯 Xem chi tiết đề thi (giống QuizDiscovery)
    const handleViewDetails = (result) => {
        try {
            console.log(`ℹ️ Xem chi tiết quiz: ${result.quiz_id}`);
            
            const percentage = (result.correct_answers / result.total_questions) * 100;
            const classification = result.classification || 
                                 (percentage >= 80 ? 'Xuất sắc' : 
                                  percentage >= 65 ? 'Khá' : 
                                  percentage >= 50 ? 'Trung bình' : 'Yếu');
            
            alert(`
📋 Chi tiết đề thi:
-------------------
📖 Tiêu đề: ${result.quiz_title}
📚 Môn học: ${result.subject}
📊 Số câu: ${result.total_questions} câu
✅ Số câu đúng: ${result.correct_answers} câu
❌ Số câu sai: ${result.wrong_answers || result.total_questions - result.correct_answers} câu
⏱️ Thời gian làm: ${result.time_taken || 'Không xác định'}
👨‍🏫 Giáo viên: ${result.creator_name || 'Không xác định'}
⭐ Điểm số: ${result.score}/10
🏆 Xếp loại: ${classification}
📅 Thời gian nộp: ${result.submitted_at || 'Không xác định'}
            `);
        } catch (err) {
            console.error('❌ Lỗi khi xem chi tiết đề thi:', err);
            alert('Không thể hiển thị thông tin chi tiết');
        }
    };

    // Xử lý phân trang
    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= pagination.totalPages) {
            fetchResults(newPage);
        }
    };

    const handleRowsPerPageChange = (e) => {
        const newRowsPerPage = parseInt(e.target.value);
        setPagination(prev => ({ 
            ...prev, 
            itemsPerPage: newRowsPerPage,
            currentPage: 1 
        }));
    };

    // Sắp xếp
    const handleSort = (column) => {
        const newSortOrder = filters.sortBy === column && filters.sortOrder === 'desc' ? 'asc' : 'desc';
        setFilters(prev => ({
            ...prev,
            sortBy: column,
            sortOrder: newSortOrder
        }));
    };

    // Effect khi component mount và khi tab/filter thay đổi
    useEffect(() => {
        fetchResults(pagination.currentPage);
    }, [activeTab, filters, pagination.itemsPerPage]);

    useEffect(() => {
        fetchStatistics();
    }, []);

    // Format date cho input
    const formatDateForInput = (dateString) => {
        if (!dateString) return '';
        return dateString.split('T')[0];
    };

    // Render sort icon
    const renderSortIcon = (column) => {
        if (filters.sortBy !== column) return <FontAwesomeIcon icon={faSort} />;
        return filters.sortOrder === 'asc' ? 
            <FontAwesomeIcon icon={faSortUp} /> : 
            <FontAwesomeIcon icon={faSortDown} />;
    };

    return (
        <div className="user-results-container">
            {/* Header */}
            <header className="results-header">
                <div className="header-content">
                    <div className="header-left">
                        <div className="header-icon-title">
                            <FontAwesomeIcon icon={faCube} className="header-icon" />
                            
                        </div>
                        
                        {statistics && (
                            <div className="statistics-badge">
                                <div className="stat-item">
                                    <strong>{statistics.total_submissions}</strong>
                                    <span>bài thi</span>
                                </div>
                                <div className="stat-item">
                                    <FontAwesomeIcon icon={faChartLine} />
                                    <strong>{statistics.average_score}/10</strong>
                                    <span>Điểm TB</span>
                                </div>
                                <div className="stat-item">
                                    <FontAwesomeIcon icon={faCube} />
                                    <strong>{statistics.accuracy}%</strong>
                                    <span>Tỷ lệ đúng</span>
                                </div>
                            </div>
                        )}
                    </div>
                    
                    <div className="header-actions">
                        <button 
                            className="filter-toggle-btn"
                            onClick={() => setShowFilters(!showFilters)}
                        >
                            <FontAwesomeIcon icon={faFilter} /> Lọc
                        </button>
                    </div>
                </div>
            </header>

            {/* Tab Navigation */}
            <div className="results-tabs-nav">
                {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        className={`results-tab-button ${activeTab === tab.key ? 'active' : ''}`}
                        onClick={() => handleTabChange(tab.key)}
                    >
                        <FontAwesomeIcon icon={tab.icon} className="tab-icon" />
                        {tab.name}
                        {statistics && tab.key !== 'all' && (
                            <span className="tab-count">
                                {statistics.by_type?.find(t => t.type === tab.key)?.count || 0}
                            </span>
                        )}
                    </button>
                ))}
            </div>
            
            {/* Filter Bar */}
            {showFilters && (
                <div className="results-filter-bar">
                    <div className="filter-row">
                        <div className="filter-group">
                            <label htmlFor="start-date">Từ ngày:</label>
                            <div className="date-input-container">
                                <input
                                    id="start-date"
                                    type="date"
                                    name="startDate"
                                    value={formatDateForInput(filters.startDate)}
                                    onChange={handleFilterChange}
                                    className="date-input"
                                />
                                <FontAwesomeIcon icon={faCalendarAlt} className="calendar-icon" />
                            </div>
                        </div>
                        
                        <div className="filter-group">
                            <label htmlFor="end-date">Đến ngày:</label>
                            <div className="date-input-container">
                                <input
                                    id="end-date"
                                    type="date"
                                    name="endDate"
                                    value={formatDateForInput(filters.endDate)}
                                    onChange={handleFilterChange}
                                    className="date-input"
                                />
                                <FontAwesomeIcon icon={faCalendarAlt} className="calendar-icon" />
                            </div>
                        </div>
                        
                        <div className="filter-group">
                            <label htmlFor="subject">Môn học:</label>
                            <select 
                                id="subject"
                                name="subject"
                                value={filters.subject}
                                onChange={handleFilterChange}
                                className="subject-select"
                            >
                                <option value="">Tất cả môn</option>
                                {subjects.map(subject => (
                                    <option key={subject} value={subject}>{subject}</option>
                                ))}
                            </select>
                        </div>
                        
                        <div className="filter-group">
                            <label htmlFor="sort-by">Sắp xếp theo:</label>
                            <select 
                                id="sort-by"
                                name="sortBy"
                                value={filters.sortBy}
                                onChange={handleFilterChange}
                                className="sort-select"
                            >
                                <option value="submitted_at">Thời gian nộp</option>
                                <option value="score">Điểm số</option>
                                <option value="quiz_title">Tên đề thi</option>
                                <option value="subject">Môn học</option>
                            </select>
                        </div>
                        
                        <div className="filter-actions">
                            <button 
                                className="apply-filter-btn"
                                onClick={applyFilters}
                                disabled={loading}
                            >
                                Áp dụng
                            </button>
                            <button 
                                className="reset-filter-btn"
                                onClick={resetFilters}
                                disabled={loading}
                            >
                                Đặt lại
                            </button>
                            <button 
                                className="refresh-btn"
                                onClick={() => fetchResults(pagination.currentPage)}
                                disabled={loading}
                            >
                                <FontAwesomeIcon icon={faSyncAlt} spin={loading} />
                                {loading ? ' Đang tải...' : ''}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Loading State */}
            {loading && (
                <div className="loading-container">
                    <div className="spinner"></div>
                    <p>Đang tải dữ liệu kết quả thi...</p>
                </div>
            )}

            {/* Error State */}
            {error && !loading && (
                <div className="error-container">
                    <div className="error-icon">!</div>
                    <p className="error-message">{error}</p>
                    <button 
                        className="retry-btn"
                        onClick={() => fetchResults(pagination.currentPage)}
                    >
                        Thử lại
                    </button>
                </div>
            )}

            {/* Data Table */}
            {!loading && !error && (
                <>
                    <div className="results-info-bar">
                        <span className="total-results">
                            Tổng cộng: <strong>{pagination.totalItems}</strong> kết quả
                        </span>
                        <span className="showing-results">
                            Hiển thị: <strong>{Math.min(pagination.itemsPerPage, results.length)}</strong> kết quả trên trang
                        </span>
                    </div>

                    <div className="results-table-wrapper">
                        <table className="results-table">
                            <thead>
                                <tr>
                                    <th>STT</th>
                                    <th onClick={() => handleSort('quiz_title')} className="sortable">
                                        Đề thi {renderSortIcon('quiz_title')}
                                    </th>
                                    <th onClick={() => handleSort('score')} className="sortable">
                                        Điểm số {renderSortIcon('score')}
                                    </th>
                                    <th>Xếp loại</th>
                                    <th>Số câu đúng</th>
                                    <th>Số câu sai</th>
                                    <th>Tổng số câu</th>
                                    <th onClick={() => handleSort('submitted_at')} className="sortable">
                                        Thời gian nộp {renderSortIcon('submitted_at')}
                                    </th>
                                    <th>Hành động</th>
                                </tr>
                            </thead>
                            <tbody>
                                {results.length === 0 ? (
                                    <tr>
                                        <td colSpan="9" className="no-data-message">
                                            <div className="empty-state">
                                                <div className="empty-icon">📝</div>
                                                <h3>Không có kết quả nào</h3>
                                                <p>Bạn chưa làm bài thi nào hoặc không có kết quả phù hợp với bộ lọc.</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    results.map((result, index) => {
                                        const rowNumber = (pagination.currentPage - 1) * pagination.itemsPerPage + index + 1;
                                        const percentage = (result.correct_answers / result.total_questions) * 100;
                                        
                                        return (
                                            <tr key={result.id} className="result-row">
                                                <td className="index-cell">{rowNumber}</td>
                                                <td className="quiz-title-cell">
                                                    <div className="quiz-title">{result.quiz_title}</div>
                                                    <div className="quiz-meta">
                                                        <span className="quiz-subject">{result.subject}</span>
                                                        <span className="quiz-level">{result.level}</span>
                                                        <span className="quiz-type">{result.quiz_type}</span>
                                                    </div>
                                                    <div className="quiz-creator">Tạo bởi: {result.creator_name}</div>
                                                </td>
                                                <td className="score-cell">
                                                    <div className="score-container">
                                                        <span className={`score-value ${percentage >= 80 ? 'excellent' : percentage >= 65 ? 'good' : percentage >= 50 ? 'average' : 'poor'}`}>
                                                            {result.score}/10
                                                        </span>
                                                        <div className="score-bar">
                                                            <div 
                                                                className="score-fill" 
                                                                style={{ width: `${percentage}%` }}
                                                            ></div>
                                                        </div>
                                                        <span className="score-percentage">{percentage.toFixed(1)}%</span>
                                                    </div>
                                                </td>
                                                <td className="classification-cell">
                                                    <span className={`classification-badge ${result.classification === 'Xuất sắc' ? 'excellent' : result.classification === 'Khá' ? 'good' : result.classification === 'Trung bình' ? 'average' : 'poor'}`}>
                                                        {result.classification}
                                                    </span>
                                                </td>
                                                <td className="correct-cell">
                                                    <span className="correct-count">{result.correct_answers}</span>
                                                </td>
                                                <td className="wrong-cell">
                                                    <span className="wrong-count">{result.wrong_answers}</span>
                                                </td>
                                                <td className="total-cell">
                                                    <span className="total-count">{result.total_questions}</span>
                                                </td>
                                                <td className="time-cell">
                                                    <div className="submission-time">{result.submitted_at}</div>
                                                    <div className="duration">Thời gian: {result.time_taken}</div>
                                                </td>
                                                <td className="action-cell">
                                                    <div className="action-buttons">
                                                        <button 
                                                            className="review-btn"
                                                            onClick={() => handleReviewQuiz(result.id)}
                                                            title="Xem lại bài thi đã làm"
                                                        >
                                                            <FontAwesomeIcon icon={faEye} /> Xem lại
                                                        </button>
                                                        <button 
                                                            className="retake-btn"
                                                            onClick={() => handleRetakeQuiz(result.quiz_id)}
                                                            title="Làm lại bài thi này"
                                                        >
                                                            <FontAwesomeIcon icon={faRedo} /> Làm lại
                                                        </button>
                                                        <button 
                                                            className="details-btn"
                                                            onClick={() => handleViewDetails(result)}
                                                            title="Xem chi tiết đề thi"
                                                        >
                                                            <FontAwesomeIcon icon={faInfoCircle} /> Chi tiết
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {pagination.totalPages > 1 && (
                        <div className="results-pagination">
                            <div className="pagination-info">
                                <label>
                                    Số hàng/trang:
                                    <select 
                                        value={pagination.itemsPerPage} 
                                        onChange={handleRowsPerPageChange}
                                        disabled={loading}
                                    >
                                        <option value={10}>10</option>
                                        <option value={20}>20</option>
                                        <option value={50}>50</option>
                                        <option value={100}>100</option>
                                    </select>
                                </label>
                                <span className="pagination-text">
                                    Hiển thị <strong>{(pagination.currentPage - 1) * pagination.itemsPerPage + 1}</strong> - 
                                    <strong> {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)}</strong> 
                                    của <strong>{pagination.totalItems}</strong> kết quả
                                </span>
                            </div>

                            <div className="pagination-controls">
                                <button 
                                    className="pagination-btn first"
                                    disabled={pagination.currentPage === 1 || loading}
                                    onClick={() => handlePageChange(1)}
                                >
                                    <FontAwesomeIcon icon={faAngleDoubleLeft} />
                                </button>
                                <button 
                                    className="pagination-btn prev"
                                    disabled={pagination.currentPage === 1 || loading}
                                    onClick={() => handlePageChange(pagination.currentPage - 1)}
                                >
                                    <FontAwesomeIcon icon={faChevronLeft} />
                                </button>
                                
                                {[...Array(Math.min(5, pagination.totalPages))].map((_, i) => {
                                    let pageNum;
                                    if (pagination.totalPages <= 5) {
                                        pageNum = i + 1;
                                    } else if (pagination.currentPage <= 3) {
                                        pageNum = i + 1;
                                    } else if (pagination.currentPage >= pagination.totalPages - 2) {
                                        pageNum = pagination.totalPages - 4 + i;
                                    } else {
                                        pageNum = pagination.currentPage - 2 + i;
                                    }
                                    
                                    if (pageNum > 0 && pageNum <= pagination.totalPages) {
                                        return (
                                            <button
                                                key={pageNum}
                                                className={`pagination-btn ${pagination.currentPage === pageNum ? 'active' : ''}`}
                                                onClick={() => handlePageChange(pageNum)}
                                                disabled={loading}
                                            >
                                                {pageNum}
                                            </button>
                                        );
                                    }
                                    return null;
                                })}
                                
                                <button 
                                    className="pagination-btn next"
                                    disabled={pagination.currentPage === pagination.totalPages || loading}
                                    onClick={() => handlePageChange(pagination.currentPage + 1)}
                                >
                                    <FontAwesomeIcon icon={faChevronRight} />
                                </button>
                                <button 
                                    className="pagination-btn last"
                                    disabled={pagination.currentPage === pagination.totalPages || loading}
                                    onClick={() => handlePageChange(pagination.totalPages)}
                                >
                                    <FontAwesomeIcon icon={faAngleDoubleRight} />
                                </button>
                            </div>

                            <div className="pagination-jump">
                                <span>Đến trang:</span>
                                <input 
                                    type="number" 
                                    min="1" 
                                    max={pagination.totalPages}
                                    defaultValue={pagination.currentPage}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            const page = parseInt(e.target.value);
                                            if (page >= 1 && page <= pagination.totalPages) {
                                                handlePageChange(page);
                                            }
                                        }
                                    }}
                                    disabled={loading}
                                />
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default UserResults;