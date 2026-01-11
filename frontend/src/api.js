// frontend/src/api.js - MERGED (giữ cấu trúc: default export api + named exports)

import axios from 'axios';

// --- KHỞI TẠO INSTANCE AXIOS ---
const API_URL = 'http://localhost:8081/api';
const api = axios.create({
    baseURL: API_URL,
    // ⭐️ FIX: THÊM withCredentials: true CHO PHÉP GỬI SESSION COOKIE
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});


// ⭐️ THÊM INTERCEPTOR RESPONSE ĐỂ DEBUG + XỬ LÝ 401 (giữ nguyên logic, không ảnh hưởng request)
api.interceptors.response.use(
    (response) => {
        // 🎯 Log nhẹ để debug
        try {
            console.log(`🌐 [API] ${String(response.config.method || '').toUpperCase()} ${response.config.url}`);
            console.log(`📦 [API] Response status: ${response.status}`);
            if (response.data) {
                console.log(`🔑 [API] success:`, response.data.success);
                console.log(`🔢 [API] has data:`, response.data && Object.prototype.hasOwnProperty.call(response.data, 'data'));
            }
        } catch (_) {}
        return response;
    },
    (error) => {
        console.error('API Error:', error.response?.status, error.message);

        if (error.response?.status === 401) {
            console.log('🛑 Lỗi 401 - Unauthorized, cần đăng nhập lại');
            localStorage.removeItem('user');

            if (window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
        }

        if (error.code === 'ECONNREFUSED' || !error.response) {
            console.error('🌐 Không thể kết nối đến server backend');
        }

        return Promise.reject(error);
    }
);

export default api;

// ----------------------------------------------------
// NAMED EXPORTS (Các hàm helper)
// ----------------------------------------------------

// 1. CHỨC NĂNG NGƯỜI DÙNG & XÁC THỰC
export const register = async (fullName, email, password, role) => {
    try {
        const res = await api.post('/admin/register', {
            fullName, email, password, role
        });
        return res;
    } catch (error) {
        throw error;
    }
};

export const login = async (email, password, role) => {
    try {
        // Giữ vớiCredentials để lưu session cookie
        const res = await api.post(
            '/admin/login',
            { email, password, role },
            { withCredentials: true }
        );
        return res.data;
    } catch (error) {
        throw error;
    }
};

// ⭐️ THÊM: Hàm login mới sử dụng endpoint /auth/login
export const authLogin = async (email, password) => {
    try {
        const res = await api.post(
            '/auth/login',
            { email, password },
            { withCredentials: true }
        );
        return res.data;
    } catch (error) {
        throw error;
    }
};

// ⭐️ THÊM: Hàm logout
export const logout = async () => {
    try {
        const res = await api.post('/auth/logout');
        return res.data;
    } catch (error) {
        throw error;
    }
};

export const getMe = async () => {
    try {
        const res = await api.get('/me');
        return res.data;
    } catch (error) {
        throw error;
    }
};

// ⭐️ THÊM: Hàm kiểm tra trạng thái đăng nhập
export const checkAuth = async () => {
    try {
        const res = await api.get('/auth/check');
        return res.data;
    } catch (error) {
        throw error;
    }
};

// ⭐️ THÊM: Hàm debug user info (nếu backend có)
export const debugUserInfo = async () => {
    try {
        const res = await api.get('/debug/user-info');
        return res.data;
    } catch (error) {
        throw error;
    }
};

export const updateProfile = async (profileData) => {
    try {
        const res = await api.post('/update-profile', profileData);
        return res.data;
    } catch (error) {
        throw error;
    }
};

export const updateProfileWithImage = async (formData) => {
    try {
        const res = await api.post('/user/profile/update', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            }
        });
        return res.data;
    } catch (error) {
        throw error;
    }
};

// ⭐️ THÊM: Hàm đổi mật khẩu
export const updatePassword = async (passwordData) => {
    try {
        const res = await api.post('/auth/change-password', passwordData);
        return res.data;
    } catch (error) {
        throw error;
    }
};

// 2. CHỨC NĂNG QUIZ/ĐỀ THI

// Hàm tạo đề thi
export const createQuiz = async (quizData) => {
    try {
        const res = await api.post('/quizzes', quizData);
        return res.data;
    } catch (error) {
        throw error;
    }
};

// Hàm lấy danh sách đề thi
export const getMyQuizzes = async () => {
    try {
        // Dùng session/cookie → chỉ cần GET
        const res = await api.get('/quizzes/my-list');
        return res.data;
    } catch (error) {
        console.error("Lỗi lấy danh sách Quiz:", error);
        return { success: false, data: [] };
    }
};

// Hàm cập nhật đề thi (ưu tiên PUT đúng REST)
export const updateQuiz = async (quizData) => {
    try {
        const res = await api.put(`/quizzes/${quizData.id}`, quizData);
        return res.data;
    } catch (error) {
        throw error;
    }
};

// 3. CHỨC NĂNG LỚP HỌC

// Tạo lớp học
export const createClass = async (classData) => {
    try {
        const email = localStorage.getItem('email');
        const res = await api.post('/create-class', { ...classData, email });
        return res.data;
    } catch (error) {
        throw error;
    }
};

// Lấy danh sách lớp
export const getMyClasses = async () => {
    try {
        const res = await api.get('/classes/my-list');
        return res.data;
    } catch (error) {
        throw error;
    }
};

// Lấy chi tiết lớp học
export const getClassDetail = async (classId) => {
    try {
        const res = await api.get(`/classes/${classId}`);
        return res.data;
    } catch (error) {
        throw error;
    }
};

// Thêm học sinh vào lớp
export const addStudentsToClass = async (classId, emailsArray) => {
    try {
        const res = await api.post(`/classes/${classId}/add-students`, {
            emails: emailsArray
        });
        return res.data;
    } catch (error) {
        throw error;
    }
};

// Lấy danh sách bài tập/đề thi của lớp
export const getClassAssignments = async (classId) => {
    try {
        const response = await api.get(`/classes/${classId}/assignments`);
        return response.data;
    } catch (error) {
        console.error("Error fetching class assignments:", error);
        return { success: false, message: error.message };
    }
};

// 4. CHỨC NĂNG LÀM BÀI THI & NỘP BÀI

// Hàm lấy chi tiết đề thi để làm bài
export const getQuizForTaking = async (quizId) => {
    try {
        const res = await api.get(`/quizzes/${quizId}`);
        return res.data;
    } catch (error) {
        throw error;
    }
};

// Hàm nộp bài thi
export const submitQuiz = async (quizId, submissionData) => {
    try {
        const res = await api.post(`/submissions/${quizId}/submit`, submissionData);
        return res.data;
    } catch (error) {
        throw error;
    }
};

// Hàm lấy danh sách bài thi discovery
export const getDiscoveryQuizzes = async () => {
    try {
        const res = await api.get('/discovery/list');
        return res.data;
    } catch (error) {
        throw error;
    }
};

// ⭐️ THÊM: Hàm lấy kết quả chi tiết bài làm
export const getSubmissionResults = async (submissionId) => {
    try {
        const res = await api.get(`/submissions/${submissionId}/results`);
        return res.data;
    } catch (error) {
        throw error;
    }
};

// ⭐️ THÊM: Hàm lấy lịch sử bài làm của user
export const getUserSubmissions = async () => {
    try {
        const res = await api.get('/user/submissions');
        return res.data;
    } catch (error) {
        throw error;
    }
};

// ⭐️ THÊM: Hàm lấy bài làm gần nhất cho một quiz
export const getLatestSubmissionForQuiz = async (quizId) => {
    try {
        const res = await api.get(`/user/submissions/quiz/${quizId}/latest`);
        return res.data;
    } catch (error) {
        throw error;
    }
};

// ⭐️ THÊM: Hàm kiểm tra sức khỏe server
export const checkServerHealth = async () => {
    try {
        const res = await api.get('/health');
        return res.data;
    } catch (error) {
        throw error;
    }
};

// ⭐️ THÊM: Hàm test API results
export const testResultsAPI = async () => {
    try {
        const res = await api.get('/test-results');
        return res.data;
    } catch (error) {
        throw error;
    }
};

// ⭐️ THÊM: Hàm tạo user test
export const createTestUser = async () => {
    try {
        const res = await api.post('/auth/create-test-user');
        return res.data;
    } catch (error) {
        throw error;
    }
};

// ----------------------------------------------------
// FORGOT PASSWORD API FUNCTIONS
// ----------------------------------------------------

export const requestPasswordReset = async (email) => {
    try {
        const res = await api.post('/auth/forgot-password', { email });
        return res.data;
    } catch (error) {
        throw error;
    }
};

export const verifyResetCode = async (resetCode) => {
    const res = await api.post('/auth/verify-reset-code', {
        code: resetCode   // ✅ ĐÚNG KEY
    });
    return res.data;
};

export const resetPassword = async (email, newPassword) => {
    const res = await api.post('/auth/reset-password', {
        email,
        newPassword   // ✅ ĐÚNG KEY
    });
    return res.data;
};


// ====================================================
// ⭐️ PHẦN MỚI: API FUNCTIONS CHO KẾT QUẢ THI
// ====================================================

export const getUserResults = async (type = 'all', filters = {}) => {
    try {
        const params = new URLSearchParams();
        params.append('type', type);

        if (filters.startDate) params.append('start_date', filters.startDate);
        if (filters.endDate) params.append('end_date', filters.endDate);
        if (filters.subject) params.append('subject', filters.subject);
        if (filters.page) params.append('page', filters.page);
        if (filters.limit) params.append('limit', filters.limit);

        const res = await api.get(`/user/results?${params.toString()}`);
        return res.data;
    } catch (error) {
        throw error;
    }
};

export const getResultsStatistics = async () => {
    try {
        const res = await api.get('/user/results/statistics');
        return res.data;
    } catch (error) {
        throw error;
    }
};

export const getResultsByType = async (type, page = 1, limit = 10) => {
    try {
        const res = await api.get(`/user/results/${type}?page=${page}&limit=${limit}`);
        return res.data;
    } catch (error) {
        throw error;
    }
};

export const exportResults = async (type = 'all', filters = {}) => {
    try {
        const params = new URLSearchParams();
        params.append('type', type);

        if (filters.startDate) params.append('start_date', filters.startDate);
        if (filters.endDate) params.append('end_date', filters.endDate);
        if (filters.subject) params.append('subject', filters.subject);

        const res = await api.get(`/user/results/export?${params.toString()}`, {
            responseType: 'blob'
        });
        return res.data;
    } catch (error) {
        throw error;
    }
};

// PROCTORING

export const sendProctorEvent = async (data) => {
    return api.post('/proctor/violation', data);
};

export const uploadProctorSnapshot = async (formData) => {
    return api.post('/proctoring/snapshot', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
};

export const fetchMyClasses = async () => {
    try {
        const response = await api.get('/user/my-classes', {
            withCredentials: true // 🔥 QUAN TRỌNG cho session
        });

        // Trả nguyên object { success, data }
        return response.data;

    } catch (error) {
        console.error('❌ Lỗi khi gọi API lấy lớp học:', error);
        return {
            success: false,
            data: []
        };
    }
};

export const fetchClassAssignments = async (classId) => {
    try {
        const res = await api.get(`/classes/${classId}/assignments`, {
            withCredentials: true
        });

        return res.data;

    } catch (error) {
        console.error('❌ Lỗi lấy bài tập lớp:', error);
        return { success: false, data: [] };
    }
};

export const fetchUserAssignmentsStatus = async (classId, userId) => {
    try {
        const res = await api.get(`/student/class-quizzes/${classId}?userId=${userId}`);
        return res.data;
    } catch (error) {
        console.error('❌ Lỗi API:', error);
        return { success: false, data: [] };
    }
};