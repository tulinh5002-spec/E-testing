import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import './styles/QuizList.teacher.css';
import './styles/QuizStatistics.css';
import logo from '../assets/image/E.png';
import defaultAvatar from '../assets/image/avata.avif';

import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { FaArrowLeft, FaChalkboardTeacher } from 'react-icons/fa';
import { BiLeftArrowAlt } from "react-icons/bi";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const sidebarItems = [
    { name: 'Cá nhân', icon: '👤' },
    { name: 'Khám phá đề thi', icon: '🔍' },
    {
        name: 'Quản lý', icon: '⚙️', subItems: [
            { name: 'Bài tập', icon: '📝', path: '/teacher/exercises', active: false },
            { name: 'Đề thi', icon: '📄', active: true },
            { name: 'Lớp học', icon: <FaChalkboardTeacher />, active: false },
            { name: 'Chuyên mục', icon: '📚' },
            { name: 'Cài đặt', icon: '🔧' },
        ]
    },
];

const QuizStatistics = ({ quizIdProp, isEmbedded = false, filterByEmails = null }) => {
    
    const params = useParams();
    const id = quizIdProp || params.id; 
    const navigate = useNavigate();
    
    const [user, setUser] = useState({ fullName: 'Người dùng', avatar: defaultAvatar });
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchUserInfo();
        fetchStats();
    }, [id, filterByEmails]); // Thêm filterByEmails vào dependency để reload khi danh sách lớp thay đổi

    const fetchUserInfo = async () => {
        try {
            const res = await api.get('/auth/check', { withCredentials: true });
            if (res.data?.isAuthenticated) {
                setUser({ fullName: res.data.user.full_name || "Người dùng", avatar: res.data.user.avatar || defaultAvatar });
            }
        } catch (error) { console.error(error); }
    };

    const fetchStats = async () => {
        if(!id) return;
        try {
            const res = await api.get(`/quizzes/${id}/statistics`);
            if (res.data.success) {
                let finalData = res.data.data;

                // console.log("--- DEBUG THỐNG KÊ ---");
                // console.log("Tổng bài làm (gốc):", finalData.detailList.length);
                // console.log("Danh sách email lớp:", filterByEmails);

                // --- LOGIC LỌC THEO LỚP ---
                // Chỉ lọc khi filterByEmails là một mảng hợp lệ (kể cả mảng rỗng)
                if (Array.isArray(filterByEmails)) {
                    
                    // 1. Lọc danh sách bài làm chi tiết: Chỉ giữ lại bài của học sinh trong lớp
                    // Sử dụng Set để tra cứu nhanh hơn và tránh lỗi logic
                    const emailSet = new Set(filterByEmails); 
                    const filteredDetails = finalData.detailList.filter(student => 
                        emailSet.has(student.email)
                    );

                    // console.log("Số bài làm sau khi lọc:", filteredDetails.length);

                    // 2. Tính lại các chỉ số dựa trên danh sách đã lọc
                    const totalStudents = filteredDetails.length;
                    
                    if (totalStudents > 0) {
                        const scores = filteredDetails.map(s => Number(s.score));
                        const avgScore = (scores.reduce((a, b) => a + b, 0) / totalStudents).toFixed(2);
                        const passedCount = scores.filter(s => s >= 5).length;
                        const failedCount = totalStudents - passedCount;

                        // Tính lại phổ điểm (Spectrum)
                        const newSpectrum = new Array(11).fill(0);
                        scores.forEach(s => {
                            if (s === 10) newSpectrum[10]++;
                            else {
                                const index = Math.floor(s);
                                if (index >= 0 && index < 10) newSpectrum[index]++;
                            }
                        });

                        // Tìm điểm phổ biến nhất (Mode)
                        const frequency = {};
                        let maxFreq = 0;
                        let modeScore = scores[0];
                        scores.forEach(s => {
                            frequency[s] = (frequency[s] || 0) + 1;
                            if (frequency[s] > maxFreq) {
                                maxFreq = frequency[s];
                                modeScore = s;
                            }
                        });

                        // Cập nhật lại object finalData
                        finalData = {
                            ...finalData,
                            totalStudents,
                            avgScore,
                            passedCount,
                            failedCount,
                            modeScore,
                            spectrum: newSpectrum,
                            detailList: filteredDetails
                        };
                    } else {
                        // Nếu sau khi lọc không còn ai -> Reset về 0
                        finalData = { 
                            ...finalData, 
                            totalStudents: 0, 
                            avgScore: 0,
                            passedCount: 0,
                            failedCount: 0,
                            modeScore: 0,
                            spectrum: new Array(11).fill(0),
                            detailList: [] 
                        };
                    }
                }
                
                setStats(finalData);
            }
        } catch (error) {
            console.error("Lỗi:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div style={{ padding: 40 }}>Đang tải thống kê...</div>;

    const renderEmptyState = () => (
        <div className="p-10 text-center" style={{padding: '40px', textAlign: 'center'}}>
            <h3>Chưa có dữ liệu thống kê cho lớp học này</h3>
            {!isEmbedded && (
                <button onClick={() => navigate(-1)} className="btn-back mt-4" style={{marginTop: '15px', cursor:'pointer'}}>
                    <FaArrowLeft /> Quay lại
                </button>
            )}
        </div>
    );

    if (!stats || stats.totalStudents === 0) {
        if (isEmbedded) return renderEmptyState();
        return (
            <div className="eduquiz-dashboard">
                <header className="main-header">
                    <div className="header-branding"><img src={logo} alt="Logo" className="header-logo" /><span className="user-name-display">{user.fullName}</span></div>
                </header>
                <div className="main-content-area">
                    <nav className="main-sidebar">{sidebarItems.map((item, index) => (<div key={index} className="sidebar-item-group"><div className={`sidebar-item ${item.subItems ? 'parent' : ''}`}>{item.icon} {item.name}</div></div>))}</nav>
                    <main className="stats-main-scroll">{renderEmptyState()}</main>
                </div>
            </div>
        );
    }

    const chartData = {
        labels: ['< 1', '< 2', '< 3', '< 4', '< 5', '< 6', '< 7', '< 8', '< 9', '< 10', '= 10'],
        datasets: [{ label: 'Số lượng', data: stats.spectrum, backgroundColor: '#1e40af', borderRadius: 4 }],
    };

    const chartOptions = {
        responsive: true,
        plugins: { legend: { display: false }, title: { display: true, text: `Phổ điểm: ${stats.quizTitle} ${isEmbedded ? '(Lớp học)' : ''}`, font: { size: 16 } } },
        scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
    };

    const renderStatsContent = () => (
        <>
            {!isEmbedded && <div className="stats-top-bar"><button onClick={() => navigate(`/quiz/detail/${id}`)} className="btn-back-link"><BiLeftArrowAlt /> Quay lại</button></div>}
            <div className="stats-content-wrapper" style={isEmbedded ? {padding: 0} : {}}>
                <div className="stats-card summary-section">
                    <h3>Chỉ số thống kê cơ bản {isEmbedded ? "(Trong lớp này)" : ""}</h3>
                    <div className="summary-grid">
                        <div className="summary-item"><span className="label">Điểm trung bình</span><span className="value text-blue">{stats.avgScore}</span></div>
                        <div className="summary-item"><span className="label">Số người thi</span><span className="value">{stats.totalStudents}</span></div>
                        <div className="summary-item"><span className="label">Đạt điểm &lt; 5</span><span className="value text-red">{stats.failedCount} <small>({stats.totalStudents > 0 ? ((stats.failedCount / stats.totalStudents) * 100).toFixed(0) : 0}%)</small></span></div>
                        <div className="summary-item"><span className="label">Đạt điểm &ge; 5</span><span className="value text-green">{stats.passedCount} <small>({stats.totalStudents > 0 ? ((stats.passedCount / stats.totalStudents) * 100).toFixed(0) : 0}%)</small></span></div>
                        <div className="summary-item"><span className="label">Điểm phổ biến nhất</span><span className="value text-orange">{stats.modeScore}</span></div>
                    </div>
                </div>
                <div className="stats-card chart-section"><h3>Biểu đồ phổ điểm</h3><div className="chart-wrapper"><Bar data={chartData} options={chartOptions} /></div></div>
                <div className="stats-card table-section">
                    <h3>Bảng điểm chi tiết</h3>
                    <table className="data-table">
                        <thead><tr><th>STT</th><th>Họ và tên</th><th>Ngày sinh</th><th>Điểm</th></tr></thead>
                        <tbody>{stats.detailList.map((student, index) => (<tr key={index}><td>{index + 1}</td><td className="font-bold">{student.full_name}</td><td>{student.dob ? new Date(student.dob).toLocaleDateString('vi-VN') : 'Chưa nhập'}</td><td className="text-blue font-bold">{Number(student.score).toFixed(2)}</td></tr>))}</tbody>
                        <tfoot><tr className="summary-row"><td colSpan="3" className="text-right label-total">Điểm trung bình</td><td className="text-blue font-bold value-total">{stats.avgScore}</td></tr></tfoot>
                    </table>
                </div>
            </div>
        </>
    );

    if (isEmbedded) return <div className="stats-main-scroll" style={{padding: '20px 0', background: 'transparent'}}>{renderStatsContent()}</div>;

    return (
        <div className="eduquiz-dashboard">
            <header className="main-header"><div className="header-branding"><img src={logo} alt="Logo" className="header-logo" /><span className="user-name-display">{user.fullName}</span></div></header>
            <div className="main-content-area">
                <nav className="main-sidebar">{sidebarItems.map((item, index) => (<div key={index} className="sidebar-item-group"><div className={`sidebar-item ${item.subItems ? 'parent' : ''}`}>{item.icon} {item.name}</div></div>))}</nav>
                <main className="stats-main-scroll">{renderStatsContent()}</main>
            </div>
        </div>
    );
};

export default QuizStatistics;