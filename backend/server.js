// server.js - HOÀN CHỈNH (ĐÃ BỎ TRÙNG, GIỮ NGUYÊN CẤU TRÚC ENDPOINTS)
require('dotenv').config();
const nodemailer = require('nodemailer');

const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const passport = require('passport');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const db = require('./config/db');
const adminRoutes = require('./routes/admin.routes');
const userRoutes = require('./routes/user.routes');
const quizRoutes = require('./routes/quizzes');

const app = express();
const PORT = process.env.PORT || 8081;

// ----------------------------------------------------------
// MAILER (GMAIL SMTP)
// ----------------------------------------------------------
const mailer = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true, // Dùng SSL cho cổng 465
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    },
    tls: {
        rejectUnauthorized: false // Tránh lỗi chứng chỉ trên localhost
    }
});

// Kiểm tra kết nối khi khởi động server
mailer.verify((error) => {
    if (error) {
        console.log("❌ Lỗi cấu hình mail:", error);
    } else {
        console.log("✅ Hệ thống mail đã sẵn sàng!");
    }
});

// ----------------------------------------------------------
// MIDDLEWARES CẦN THIẾT
// ----------------------------------------------------------
app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(process.env.SESSION_SECRET));

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false,
        maxAge: 24 * 60 * 60 * 1000
    }
}));

app.use(passport.initialize());
app.use(passport.session());

app.use('/uploads/avatars', express.static('uploads/avatars'));

// ----------------------------------------------------------
// PASSPORT (SESSION)
// ----------------------------------------------------------
passport.serializeUser((user, done) => done(null, user.id));

passport.deserializeUser(async (id, done) => {
    try {
        const [users] = await db.execute(
            'SELECT id, email, full_name, role FROM users WHERE id = ?',
            [id]
        );
        if (users.length === 0) return done(null, false);
        done(null, users[0]);
    } catch (err) {
        done(err);
    }
});

// ----------------------------------------------------------
// MIDDLEWARE BẢO VỆ ROUTE
// ----------------------------------------------------------
function ensureAuthenticated(req, res, next) {
    if (req.isAuthenticated()) {
        return next();
    }
    return res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
}

// ----------------------------------------------------------
// ROUTES (MODULE)
// ----------------------------------------------------------
app.use('/api/admin', adminRoutes);
app.use('/api/user', userRoutes);
app.use('/api/quizzes', quizRoutes);

// ====================================================
// AUTH
// ====================================================

// ================= AUTH CHECK =================
app.get('/api/auth/check', (req, res) => {
    if (req.isAuthenticated()) {
        return res.json({
            success: true,
            isAuthenticated: true,
            user: {
                id: req.user.id,
                email: req.user.email,
                full_name: req.user.full_name,
                role: req.user.role
            }
        });
    }
    return res.json({ success: true, isAuthenticated: false });
});

// ================= LOGIN =================
// 🎯 ENDPOINT ĐĂNG NHẬP ĐƠN GIẢN (GIỮ NGUYÊN FLOW req.login)
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        console.log(`🔐 Đang đăng nhập với email: ${email}`);

        // Tìm user trong database
        const [users] = await db.execute(`
            SELECT id, email, password_hash, full_name, role
            FROM users
            WHERE email = ?
        `, [email]);

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Email không tồn tại'
            });
        }

        const user = users[0];

        // ✅ Hỗ trợ cả user cũ (password_hash dạng plain) và user mới (bcrypt)
        let isMatch = false;
        if (!user.password_hash) {
            isMatch = false;
        } else if (!String(user.password_hash).startsWith('$2')) {
            isMatch = String(password) === String(user.password_hash);
        } else {
            isMatch = await bcrypt.compare(password, user.password_hash);
        }

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Mật khẩu không đúng'
            });
        }

        // Đăng nhập thành công - lưu user vào session
      req.login(user, (err) => {
    if (err) {
        console.error('Lỗi khi login:', err);
        return res.status(500).json({ success: false, message: 'Lỗi server' });
    }

    // ⭐️ BẮT BUỘC: Lưu session xong rồi mới res.json
    req.session.save((saveErr) => {
        if (saveErr) {
            return res.status(500).json({ success: false, message: 'Lỗi lưu session' });
        }
        return res.json({
            success: true,
            message: 'Đăng nhập thành công',
            user: {
                id: user.id,
                email: user.email,
                full_name: user.full_name,
                role: user.role
            }
        });
    });
});

    } catch (error) {
        console.error('❌ Lỗi đăng nhập:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi server khi đăng nhập'
        });
    }
});

// ================= LOGOUT =================
app.post('/api/auth/logout', (req, res) => {
    req.logout((err) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Lỗi khi đăng xuất'
            });
        }
        return res.json({
            success: true,
            message: 'Đăng xuất thành công'
        });
    });
});

// ================= CHANGE PASSWORD =================
app.post('/api/auth/change-password', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;
        const { currentPassword, newPassword } = req.body;

        const [rows] = await db.execute(
            'SELECT password_hash FROM users WHERE id = ?',
            [userId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'User không tồn tại' });
        }

        const user = rows[0];

        let isMatch = false;

        // user cũ (plain)
        if (user.password_hash && !String(user.password_hash).startsWith('$2')) {
            isMatch = String(currentPassword) === String(user.password_hash);
        }
        // user mới (bcrypt)
        else {
            isMatch = await bcrypt.compare(currentPassword, user.password_hash || '');
        }

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Mật khẩu hiện tại không đúng'
            });
        }

        const newHash = await bcrypt.hash(newPassword, 10);

        await db.execute(
            'UPDATE users SET password_hash = ? WHERE id = ?',
            [newHash, userId]
        );

        req.logout(() => {
            req.session.destroy(() => {
                res.json({
                    success: true,
                    message: 'Đổi mật khẩu thành công, vui lòng đăng nhập lại'
                });
            });
        });

    } catch (err) {
        console.error('❌ Change password error:', err);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ================= FORGOT PASSWORD (EMAIL CODE) =================
app.post('/api/auth/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập email'
            });
        }

        const [users] = await db.execute(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        // Không tiết lộ email có tồn tại hay không
        if (users.length === 0) {
            return res.json({
                success: true,
                message: 'Nếu email tồn tại, mã xác nhận đã được gửi'
            });
        }

        const userId = users[0].id;

        // 🔐 Sinh mã 6 số
        const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 2 * 60 * 1000); // 2 phút

        // 💾 Lưu DB
        await db.execute(
            `
            UPDATE users
            SET reset_code = ?, reset_code_expires = ?
            WHERE id = ?
            `,
            [resetCode, expiresAt, userId]
        );

        // ✉️ Gửi email
        await mailer.sendMail({
    from: `"VKU System" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Mã xác nhận đặt lại mật khẩu',
    html: `
        <div style="font-family:Arial,sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
            <h2 style="color:#2563eb">Mã xác nhận của bạn</h2>
            <p>Vui lòng nhập mã dưới đây để đặt lại mật khẩu:</p>
            <div style="font-size: 30px; font-weight: bold; color: #2563eb; background: #f0f4ff; padding: 10px; text-align: center; border-radius: 5px;">
                ${resetCode}
            </div>
            <p>Mã có hiệu lực trong <b>5 phút</b>.</p>
        </div>
    `
});
        return res.json({
            success: true,
            message: 'Mã xác nhận đã được gửi về email'
        });

    } catch (error) {
        console.error('❌ Forgot password error:', error);
        return res.status(500).json({
            success: false,
            message: 'Không thể gửi email'
        });
    }
});

app.post('/api/auth/verify-reset-code', async (req, res) => {
    try {
        const { code } = req.body;

        if (!code) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu mã xác nhận'
            });
        }

        const [rows] = await db.execute(
            `
            SELECT id, reset_code_expires
            FROM users
            WHERE reset_code = ?
            `,
            [code]
        );

        if (rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Mã xác nhận không đúng'
            });
        }

        const user = rows[0];

        if (new Date(user.reset_code_expires) < new Date()) {
            return res.status(400).json({
                success: false,
                message: 'Mã xác nhận đã hết hạn'
            });
        }

        return res.json({
            success: true,
            message: 'Mã xác nhận hợp lệ'
        });

    } catch (err) {
        console.error('❌ Verify reset code error:', err);
        return res.status(500).json({
            success: false,
            message: 'Lỗi server'
        });
    }
});


app.post('/api/auth/reset-password', async (req, res) => {
    try {
        const { email, newPassword } = req.body;

        if (!email || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu email hoặc mật khẩu mới'
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Mật khẩu phải có ít nhất 6 ký tự'
            });
        }

        const [rows] = await db.execute(
            `
            SELECT id, reset_code, reset_code_expires
            FROM users
            WHERE email = ?
            `,
            [email]
        );

        if (rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Email không hợp lệ'
            });
        }

        const user = rows[0];

        if (!user.reset_code || !user.reset_code_expires) {
            return res.status(400).json({
                success: false,
                message: 'Yêu cầu đặt lại mật khẩu không hợp lệ'
            });
        }

        // Hash mật khẩu mới
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Update mật khẩu + xóa reset_code
        await db.execute(
            `
            UPDATE users
            SET password_hash = ?, reset_code = NULL, reset_code_expires = NULL
            WHERE id = ?
            `,
            [hashedPassword, user.id]
        );

        return res.json({
            success: true,
            message: 'Đặt lại mật khẩu thành công'
        });

    } catch (error) {
        console.error('❌ Reset password error:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi server'
        });
    }
});

// ====================================================
// ⭐️ ENDPOINTS KẾT QUẢ THI (USER)
// ====================================================

// 🎯 ENDPOINT LẤY KẾT QUẢ THI VỚI PHÂN LOẠI + FILTER + PAGINATION
app.get('/api/user/results', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;
        const { type, start_date, end_date, subject, page = 1, limit = 10 } = req.query;

        console.log(`🔍 [RESULTS] Lấy kết quả thi cho user ${userId}, type: ${type}`);

        let countSql = `
            SELECT COUNT(*) as total
            FROM quiz_submissions qs
            INNER JOIN quizzes q ON qs.quiz_id = q.id
            WHERE qs.user_id = ?
        `;

        let sql = `
            SELECT
                qs.id as submission_id,
                qs.score,
                qs.correct_answers,
                qs.total_questions,
                qs.time_taken,
                qs.submitted_at,
                q.id as quiz_id,
                q.title as quiz_title,
                q.subject,
                q.level,
                q.type as quiz_type,
                q.duration_minutes,
                u.full_name as creator_name,
                (qs.total_questions - qs.correct_answers) as wrong_answers,
                ROUND((qs.correct_answers / qs.total_questions) * 100, 1) as percentage,
                CASE
                    WHEN (qs.correct_answers / qs.total_questions) >= 0.8 THEN 'Xuất sắc'
                    WHEN (qs.correct_answers / qs.total_questions) >= 0.65 THEN 'Khá'
                    WHEN (qs.correct_answers / qs.total_questions) >= 0.5 THEN 'Trung bình'
                    ELSE 'Yếu'
                END as classification
            FROM quiz_submissions qs
            INNER JOIN quizzes q ON qs.quiz_id = q.id
            LEFT JOIN users u ON q.user_id = u.id
            WHERE qs.user_id = ?
        `;

        const countParams = [userId];
        const params = [userId];

        if (type && type !== 'all') {
            countSql += ` AND q.type = ?`;
            sql += ` AND q.type = ?`;
            countParams.push(type);
            params.push(type);
        }

        if (subject) {
            countSql += ` AND q.subject LIKE ?`;
            sql += ` AND q.subject LIKE ?`;
            countParams.push(`%${subject}%`);
            params.push(`%${subject}%`);
        }

        if (start_date) {
            countSql += ` AND DATE(qs.submitted_at) >= ?`;
            sql += ` AND DATE(qs.submitted_at) >= ?`;
            countParams.push(start_date);
            params.push(start_date);
        }

        if (end_date) {
            countSql += ` AND DATE(qs.submitted_at) <= ?`;
            sql += ` AND DATE(qs.submitted_at) <= ?`;
            countParams.push(end_date);
            params.push(end_date);
        }

        const [countResult] = await db.execute(countSql, countParams);
        const total = countResult[0].total;

        const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
        sql += ` ORDER BY qs.submitted_at DESC LIMIT ? OFFSET ?`;
        params.push(parseInt(limit, 10), offset);

        const [rows] = await db.execute(sql, params);

        const results = rows.map(row => {
            const timeTakenMinutes = Math.floor((row.time_taken || 0) / 60);
            const timeTakenSeconds = (row.time_taken || 0) % 60;

            return {
                id: row.submission_id,
                quiz_id: row.quiz_id,
                quiz_title: row.quiz_title,
                score: parseFloat(row.score || 0).toFixed(1),
                classification: row.classification,
                correct_answers: row.correct_answers,
                wrong_answers: row.wrong_answers,
                total_questions: row.total_questions,
                time_taken: `${timeTakenMinutes}:${timeTakenSeconds.toString().padStart(2, '0')}`,
                submitted_at: new Date(row.submitted_at).toLocaleString('vi-VN'),
                subject: row.subject,
                level: row.level,
                quiz_type: row.quiz_type,
                percentage: row.percentage,
                creator_name: row.creator_name
            };
        });

        return res.json({
            success: true,
            data: results,
            count: total,
            pagination: {
                current_page: parseInt(page, 10),
                total_pages: Math.ceil(total / limit),
                total_items: total,
                items_per_page: parseInt(limit, 10),
                has_next: parseInt(page, 10) < Math.ceil(total / limit),
                has_prev: parseInt(page, 10) > 1
            },
            message: `Tìm thấy ${results.length} kết quả thi`
        });

    } catch (error) {
        console.error("❌ [RESULTS] Lỗi khi lấy kết quả thi:", error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi server khi tải kết quả thi'
        });
    }
});

// 🎯 ENDPOINT LẤY THỐNG KÊ KẾT QUẢ THI
app.get('/api/user/results/statistics', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;

        const [stats] = await db.execute(`
            SELECT
                COUNT(*) as total_submissions,
                AVG(score) as average_score,
                MAX(score) as best_score,
                MIN(score) as worst_score,
                SUM(correct_answers) as total_correct,
                SUM(total_questions) as total_questions,
                SUM(time_taken) as total_time_spent,
                COUNT(DISTINCT quiz_id) as unique_quizzes_taken,
                COUNT(DISTINCT q.subject) as subjects_count
            FROM quiz_submissions qs
            INNER JOIN quizzes q ON qs.quiz_id = q.id
            WHERE qs.user_id = ?
        `, [userId]);

        const stat = stats[0];
        const avgScore = parseFloat(stat.average_score || 0).toFixed(1);
        const accuracy = stat.total_questions > 0
            ? ((stat.total_correct / stat.total_questions) * 100).toFixed(1)
            : 0;

        const [typeStats] = await db.execute(`
            SELECT
                q.type,
                COUNT(*) as count,
                AVG(qs.score) as avg_score,
                MAX(qs.score) as max_score
            FROM quiz_submissions qs
            INNER JOIN quizzes q ON qs.quiz_id = q.id
            WHERE qs.user_id = ?
            GROUP BY q.type
            ORDER BY count DESC
        `, [userId]);

        const [subjectStats] = await db.execute(`
            SELECT
                q.subject,
                COUNT(*) as count,
                AVG(qs.score) as avg_score
            FROM quiz_submissions qs
            INNER JOIN quizzes q ON qs.quiz_id = q.id
            WHERE qs.user_id = ?
            GROUP BY q.subject
            ORDER BY count DESC
            LIMIT 5
        `, [userId]);

        return res.json({
            success: true,
            data: {
                total_submissions: stat.total_submissions,
                average_score: avgScore,
                best_score: parseFloat(stat.best_score || 0).toFixed(1),
                worst_score: parseFloat(stat.worst_score || 0).toFixed(1),
                accuracy: accuracy,
                total_time_spent: Math.floor((stat.total_time_spent || 0) / 60), // phút
                unique_quizzes_taken: stat.unique_quizzes_taken,
                subjects_count: stat.subjects_count,
                by_type: typeStats,
                by_subject: subjectStats
            }
        });

    } catch (error) {
        console.error("❌ [STATS] Lỗi khi lấy thống kê:", error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi server khi tải thống kê'
        });
    }
});

// 🎯 ENDPOINT LẤY KẾT QUẢ THEO TỪNG LOẠI (PAGINATION)
app.get('/api/user/results/:type', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;
        const { type } = req.params;
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const offset = (page - 1) * limit;

        const [countResult] = await db.execute(`
            SELECT COUNT(*) as total
            FROM quiz_submissions qs
            INNER JOIN quizzes q ON qs.quiz_id = q.id
            WHERE qs.user_id = ? AND q.type = ?
        `, [userId, type]);

        const total = countResult[0].total;
        const totalPages = Math.ceil(total / limit);

        const [rows] = await db.execute(`
            SELECT
                qs.*,
                q.title as quiz_title,
                q.subject,
                q.level,
                q.type as quiz_type,
                u.full_name as creator_name
            FROM quiz_submissions qs
            INNER JOIN quizzes q ON qs.quiz_id = q.id
            LEFT JOIN users u ON q.user_id = u.id
            WHERE qs.user_id = ? AND q.type = ?
            ORDER BY qs.submitted_at DESC
            LIMIT ? OFFSET ?
        `, [userId, type, limit, offset]);

        const results = rows.map(row => ({
            id: row.id,
            quiz_id: row.quiz_id,
            quiz_title: row.quiz_title,
            score: parseFloat(row.score || 0).toFixed(1),
            correct_answers: row.correct_answers,
            total_questions: row.total_questions,
            time_taken: `${Math.floor((row.time_taken || 0) / 60)}:${((row.time_taken || 0) % 60).toString().padStart(2, '0')}`,
            submitted_at: new Date(row.submitted_at).toLocaleString('vi-VN'),
            subject: row.subject,
            classification: (row.score || 0) >= 8 ? 'Xuất sắc' : (row.score || 0) >= 6.5 ? 'Khá' : (row.score || 0) >= 5 ? 'Trung bình' : 'Yếu'
        }));

        return res.json({
            success: true,
            data: results,
            pagination: {
                current_page: page,
                total_pages: totalPages,
                total_items: total,
                items_per_page: limit,
                has_next: page < totalPages,
                has_prev: page > 1
            }
        });

    } catch (error) {
        console.error("❌ Lỗi khi lấy kết quả theo type:", error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi server khi tải kết quả'
        });
    }
});

// 🎯 ENDPOINT EXPORT KẾT QUẢ RA CSV
app.get('/api/user/results/export', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;
        const { type, start_date, end_date, subject } = req.query;

        let sql = `
            SELECT
                qs.id as 'ID Bài làm',
                q.title as 'Tên đề thi',
                q.subject as 'Môn học',
                q.level as 'Cấp độ',
                q.type as 'Loại bài thi',
                qs.score as 'Điểm số',
                qs.correct_answers as 'Số câu đúng',
                qs.total_questions as 'Tổng số câu',
                (qs.total_questions - qs.correct_answers) as 'Số câu sai',
                CONCAT(FLOOR(qs.time_taken / 60), ':', LPAD(qs.time_taken % 60, 2, '0')) as 'Thời gian làm bài',
                DATE_FORMAT(qs.submitted_at, '%d/%m/%Y %H:%i:%s') as 'Thời gian nộp bài',
                CASE
                    WHEN (qs.correct_answers / qs.total_questions) >= 0.8 THEN 'Xuất sắc'
                    WHEN (qs.correct_answers / qs.total_questions) >= 0.65 THEN 'Khá'
                    WHEN (qs.correct_answers / qs.total_questions) >= 0.5 THEN 'Trung bình'
                    ELSE 'Yếu'
                END as 'Xếp loại',
                ROUND((qs.correct_answers / qs.total_questions) * 100, 1) as 'Tỷ lệ đúng (%)',
                u.full_name as 'Người tạo đề'
            FROM quiz_submissions qs
            INNER JOIN quizzes q ON qs.quiz_id = q.id
            LEFT JOIN users u ON q.user_id = u.id
            WHERE qs.user_id = ?
        `;

        const params = [userId];

        if (type && type !== 'all') {
            sql += ` AND q.type = ?`;
            params.push(type);
        }

        if (subject) {
            sql += ` AND q.subject LIKE ?`;
            params.push(`%${subject}%`);
        }

        if (start_date) {
            sql += ` AND DATE(qs.submitted_at) >= ?`;
            params.push(start_date);
        }

        if (end_date) {
            sql += ` AND DATE(qs.submitted_at) <= ?`;
            params.push(end_date);
        }

        sql += ` ORDER BY qs.submitted_at DESC`;

        const [rows] = await db.execute(sql, params);

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Không có dữ liệu để export'
            });
        }

        const headers = Object.keys(rows[0]);
        const csvRows = [headers.join(',')];

        rows.forEach(row => {
            const values = headers.map(header => {
                const value = row[header];
                return `"${String(value ?? '').replace(/"/g, '""')}"`;
            });
            csvRows.push(values.join(','));
        });

        const csvContent = csvRows.join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=ket-qua-thi-${Date.now()}.csv`);

        return res.send(csvContent);

    } catch (error) {
        console.error("❌ Lỗi khi export kết quả:", error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi server khi export kết quả'
        });
    }
});

// ====================================================
// QUIZZES / SUBMISSIONS (GIỮ NGUYÊN ENDPOINTS CŨ)
// ====================================================

// 🎯 ENDPOINT LẤY DANH SÁCH ĐỀ THI CỦA USER (FIX HOÀN TOÀN)
app.get('/api/quizzes/my-list', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        console.log(`🎯 [API] /quizzes/my-list - User: ${userId}, Role: ${userRole}`);

        if (userRole === 'student') {
            const sql = `
                SELECT
                    q.id as quiz_id,
                    q.title,
                    q.subject,
                    q.level,
                    q.duration_minutes,
                    q.created_at as quiz_created_at,
                    u.full_name as creator_name,
                    COUNT(qs.id) as attempt_count,
                    MAX(qs.score) as best_score,
                    MAX(qs.correct_answers) as best_correct,
                    MAX(qs.total_questions) as total_questions,
                    MAX(qs.submitted_at) as last_submission_date,
                    (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) as question_count
                FROM quiz_submissions qs
                INNER JOIN quizzes q ON qs.quiz_id = q.id
                LEFT JOIN users u ON q.user_id = u.id
                WHERE qs.user_id = ?
                GROUP BY qs.quiz_id, q.title, q.subject, q.level, q.duration_minutes, q.created_at, u.full_name
                ORDER BY last_submission_date DESC
                LIMIT 50
            `;

            const [rows] = await db.execute(sql, [userId]);

            const quizzesWithStatus = rows.map(quiz => {
                const bestScore = (quiz.best_score !== null && quiz.best_score !== undefined)
                    ? parseFloat(quiz.best_score).toFixed(1)
                    : '0.0';

                const questionCount = quiz.question_count || quiz.total_questions || 0;
                const lastSubmissionDate = quiz.last_submission_date || quiz.quiz_created_at;

                return {
                    id: quiz.quiz_id,
                    title: quiz.title || 'Đề thi không có tiêu đề',
                    subject: quiz.subject || 'Tổng hợp',
                    level: quiz.level || 'Trung bình',
                    questions: questionCount,
                    duration: quiz.duration_minutes || 60,
                    duration_minutes: quiz.duration_minutes || 60,
                    created_at: quiz.quiz_created_at,
                    last_submission_date: lastSubmissionDate,
                    status: 'Completed',
                    class_name: quiz.subject || 'Tổng hợp',
                    type: 'taken',
                    is_creator: false,
                    creator_name: quiz.creator_name || 'Không xác định',
                    best_score: bestScore,
                    best_correct: quiz.best_correct || 0,
                    total_questions: quiz.total_questions || questionCount,
                    attempt_count: quiz.attempt_count || 1
                };
            });

            return res.json({
                success: true,
                role: 'student',
                data: quizzesWithStatus,
                count: quizzesWithStatus.length,
                message: quizzesWithStatus.length > 0
                    ? `Tìm thấy ${quizzesWithStatus.length} đề thi đã làm`
                    : 'Bạn chưa làm bài thi nào'
            });

        } else if (userRole === 'general_user') {
            const [createdQuizzes] = await db.execute(`
                SELECT
                    q.id,
                    q.title,
                    q.level,
                    q.subject,
                    q.visibility,
                    q.status,
                    q.created_at,
                    q.duration_minutes,
                    q.user_id as creator_id,
                    u.full_name as creator_name,
                    (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) as question_count
                FROM quizzes q
                LEFT JOIN users u ON q.user_id = u.id
                WHERE q.user_id = ?
                ORDER BY q.created_at DESC
                LIMIT 50
            `, [userId]);

            const [takenQuizzes] = await db.execute(`
                SELECT
                    q.id as quiz_id,
                    q.title,
                    q.subject,
                    q.level,
                    q.duration_minutes,
                    q.created_at as quiz_created_at,
                    u.full_name as creator_name,
                    COUNT(qs.id) as attempt_count,
                    MAX(qs.score) as best_score,
                    MAX(qs.correct_answers) as best_correct,
                    MAX(qs.total_questions) as total_questions,
                    MAX(qs.submitted_at) as last_submission_date,
                    (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) as question_count
                FROM quiz_submissions qs
                INNER JOIN quizzes q ON qs.quiz_id = q.id
                LEFT JOIN users u ON q.user_id = u.id
                WHERE qs.user_id = ? AND q.user_id != ?
                GROUP BY qs.quiz_id, q.title, q.subject, q.level, q.duration_minutes, q.created_at, u.full_name
                ORDER BY last_submission_date DESC
                LIMIT 50
            `, [userId, userId]);

            const created = createdQuizzes.map(quiz => ({
                id: quiz.id,
                title: quiz.title || 'Đề thi không có tiêu đề',
                subject: quiz.subject || 'Tổng hợp',
                level: quiz.level || 'Trung bình',
                questions: quiz.question_count || 0,
                duration: quiz.duration_minutes || 60,
                duration_minutes: quiz.duration_minutes || 60,
                created_at: quiz.created_at,
                status: quiz.status || 'Draft',
                class_name: quiz.subject || 'Tổng hợp',
                type: 'created',
                is_creator: true,
                creator_name: quiz.creator_name || 'Bạn'
            }));

            const taken = takenQuizzes.map(quiz => ({
                id: quiz.quiz_id,
                title: quiz.title || 'Đề thi không có tiêu đề',
                subject: quiz.subject || 'Tổng hợp',
                level: quiz.level || 'Trung bình',
                questions: quiz.question_count || 0,
                duration: quiz.duration_minutes || 60,
                duration_minutes: quiz.duration_minutes || 60,
                created_at: quiz.quiz_created_at,
                last_submission_date: quiz.last_submission_date,
                status: 'Completed',
                class_name: quiz.subject || 'Tổng hợp',
                type: 'taken',
                is_creator: false,
                creator_name: quiz.creator_name || 'Không xác định',
                best_score: quiz.best_score ? parseFloat(quiz.best_score).toFixed(1) : '0.0',
                best_correct: quiz.best_correct || 0,
                total_questions: quiz.total_questions || quiz.question_count || 0,
                attempt_count: quiz.attempt_count || 1
            }));

            const allQuizzes = [...created, ...taken];

            return res.json({
                success: true,
                role: 'general_user',
                data: allQuizzes,
                count: allQuizzes.length,
                message: allQuizzes.length > 0
                    ? `Tìm thấy ${allQuizzes.length} đề thi`
                    : 'Chưa có đề thi nào'
            });
        }

        return res.json({
            success: true,
            role: userRole,
            data: [],
            count: 0,
            message: `Role ${userRole} chưa được hỗ trợ`
        });

    } catch (error) {
        console.error("❌ [API ERROR] Lỗi khi lấy danh sách đề thi:", error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi server khi tải danh sách đề thi: ' + error.message,
            error_details: error.stack
        });
    }
});

// 🎯 ENDPOINT DEBUG: KIỂM TRA THÔNG TIN USER VÀ BÀI LÀM
app.get('/api/debug/user-info', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        const [submissions] = await db.execute(`
            SELECT
                qs.id as submission_id,
                qs.quiz_id,
                qs.score,
                qs.submitted_at,
                q.title as quiz_title,
                qs.correct_answers,
                qs.total_questions
            FROM quiz_submissions qs
            LEFT JOIN quizzes q ON qs.quiz_id = q.id
            WHERE qs.user_id = ?
            ORDER BY qs.submitted_at DESC
            LIMIT 10
        `, [userId]);

        const [createdQuizzes] = await db.execute(`
            SELECT COUNT(*) as created_count FROM quizzes WHERE user_id = ?
        `, [userId]);

        const [directSubmissions] = await db.execute(`
            SELECT
                quiz_id,
                COUNT(*) as submission_count,
                MAX(score) as max_score,
                MAX(submitted_at) as last_submission
            FROM quiz_submissions
            WHERE user_id = ?
            GROUP BY quiz_id
            ORDER BY last_submission DESC
        `, [userId]);

        const [testQuizzes] = await db.execute(`
            SELECT
                q.id as quiz_id,
                q.title,
                q.subject,
                COUNT(qs.id) as attempt_count,
                MAX(qs.score) as best_score
            FROM quiz_submissions qs
            INNER JOIN quizzes q ON qs.quiz_id = q.id
            WHERE qs.user_id = ?
            GROUP BY q.id
            ORDER BY MAX(qs.submitted_at) DESC
        `, [userId]);

        return res.json({
            success: true,
            user: {
                id: req.user.id,
                email: req.user.email,
                full_name: req.user.full_name,
                role: req.user.role
            },
            submissions,
            direct_submissions_debug: directSubmissions,
            created_quizzes: createdQuizzes[0].created_count,
            total_submissions: submissions.length,
            test_quizzes: testQuizzes,
            test_count: testQuizzes.length,
            message: `User ${userId} (${userRole}) có ${submissions.length} bài thi đã làm, tìm thấy ${testQuizzes.length} quizzes`
        });

    } catch (error) {
        console.error('Debug error:', error);
        return res.status(500).json({ success: false, error: error.message });
    }
});

// 🎯 ENDPOINT MỚI: LẤY BÀI LÀM GẦN NHẤT CỦA USER CHO 1 QUIZ
app.get('/api/user/submissions/quiz/:quizId/latest', ensureAuthenticated, async (req, res) => {
    try {
        const { quizId } = req.params;
        const userId = req.user.id;

        const [submissionRows] = await db.execute(`
            SELECT id, score, submitted_at, correct_answers, total_questions
            FROM quiz_submissions
            WHERE user_id = ? AND quiz_id = ?
            ORDER BY submitted_at DESC
            LIMIT 1
        `, [userId, quizId]);

        if (submissionRows.length === 0) {
            return res.json({
                success: false,
                message: 'Không tìm thấy bài làm nào'
            });
        }

        const submission = submissionRows[0];
        submission.score = parseFloat(submission.score || 0).toFixed(1);

        return res.json({
            success: true,
            data: submission
        });

    } catch (error) {
        console.error("❌ Lỗi khi lấy bài làm gần nhất:", error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi server khi tải bài làm'
        });
    }
});

// 🎯 ENDPOINT DISCOVERY - LẤY ĐỀ THI CÔNG KHAI
app.get('/api/discovery/list', async (req, res) => {
    try {
        const sql = `
            SELECT
                q.id,
                q.title,
                q.level,
                q.subject,
                q.visibility,
                q.status,
                q.created_at,
                q.duration_minutes,
                u.full_name as author_name,
                (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) as question_count
            FROM quizzes q
            LEFT JOIN users u ON q.user_id = u.id
            WHERE q.visibility = 'public' AND (q.status = 'published' OR q.status IS NULL)
            ORDER BY q.created_at DESC
            LIMIT 50
        `;

        const [rows] = await db.execute(sql);

        return res.json({
            success: true,
            data: rows.map(quiz => ({
                id: quiz.id,
                title: quiz.title,
                level: quiz.level,
                subject: quiz.subject,
                author: quiz.author_name,
                questions: quiz.question_count,
                duration_minutes: quiz.duration_minutes,
                created_at: quiz.created_at
            }))
        });

    } catch (error) {
        console.error("Lỗi khi lấy danh sách discovery:", error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi server khi tải danh sách đề thi'
        });
    }
});



// 🎯 ENDPOINT LẤY CHI TIẾT BÀI THI (FULL + PUBLIC + SETTINGS)
app.get('/api/quizzes/:id', async (req, res) => {
    try {
        const quizId = req.params.id;
        console.log(`📥 Đang tải bài thi ID: ${quizId}`);

        // ⭐ LẤY THÔNG TIN BÀI THI + NGƯỜI TẠO
        const [quizRows] = await db.execute(`
            SELECT 
                q.id,
                q.title,
                q.description,
                q.duration_minutes,
                q.attempts_allowed,
                q.level,
                q.subject,
                q.visibility,
                q.status,
                q.access_password,
                q.start_time,
                q.end_time,
                q.user_id,
                q.created_at,
                q.is_proctored,
                q.shuffle_questions,
                q.shuffle_answers,
                u.full_name AS creator_name
            FROM quizzes q
            LEFT JOIN users u ON q.user_id = u.id
            WHERE q.id = ?
              AND (
                    q.visibility = 'public'
                 OR q.status = 'published'
                 OR q.status IS NULL
                 OR q.user_id IS NOT NULL
              )
        `, [quizId]);

        if (quizRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy bài thi hoặc bạn không có quyền truy cập'
            });
        }

        const quiz = quizRows[0];
        console.log(`✅ Đã tải bài thi: ${quiz.title}`);

        // ⭐ ĐẾM SỐ CÂU HỎI
        const [[countRow]] = await db.execute(
            `SELECT COUNT(*) AS question_count FROM questions WHERE quiz_id = ?`,
            [quizId]
        );

        // ⭐ ĐẾM SỐ NGƯỜI THAM GIA (UNIQUE)
        const [[attemptRow]] = await db.execute(
            `SELECT COUNT(DISTINCT user_id) AS attempt_count FROM quiz_submissions WHERE quiz_id = ?`,
            [quizId]
        );

        // ⭐ LẤY DANH SÁCH CÂU HỎI
        const [questionRows] = await db.execute(`
            SELECT id, content, question_type, points, created_at
            FROM questions
            WHERE quiz_id = ?
            ORDER BY id
        `, [quizId]);

        const questionsWithOptions = await Promise.all(
            questionRows.map(async (q) => {
                try {
                    const [options] = await db.execute(`
                        SELECT id, content, is_correct
                        FROM answers
                        WHERE question_id = ?
                        ORDER BY id
                    `, [q.id]);

                    return { ...q, options };
                } catch (err) {
                    console.error(`❌ Lỗi lấy answers cho question ${q.id}:`, err);
                    return { ...q, options: [] };
                }
            })
        );

        // ⭐ LỚP ĐƯỢC GIAO
        let assignedClasses = [];
        try {
            const [classRows] = await db.execute(
                `SELECT class_id FROM quiz_class WHERE quiz_id = ?`,
                [quizId]
            );
            assignedClasses = classRows.map(c => c.class_id);
        } catch (e) {
            console.warn("⚠️ quiz_class chưa tồn tại:", e.message);
        }

        // ⭐ USER ĐƯỢC PHÉP
        let allowedStudents = [];
        try {
            const [allowedUsers] = await db.execute(`
                SELECT u.email
                FROM quiz_allowed_users qa
                JOIN users u ON qa.user_id = u.id
                WHERE qa.quiz_id = ?
            `, [quizId]);
            allowedStudents = allowedUsers.map(u => u.email);
        } catch (e) {
            console.warn("⚠️ quiz_allowed_users chưa tồn tại:", e.message);
        }

        // 🎯 TRẢ DATA
        return res.json({
            success: true,
            data: {
                ...quiz,
                creator: quiz.creator_name,
                questions_count: countRow.question_count,
                attempts: attemptRow.attempt_count,
                questions: questionsWithOptions,
                assigned_classes: assignedClasses,
                allowed_students: allowedStudents
            }
        });

    } catch (error) {
        console.error("❌ Lỗi khi lấy chi tiết bài thi:", error);

        if (error.code === 'ER_BAD_FIELD_ERROR') {
            return res.status(500).json({
                success: false,
                message: `Lỗi DB: ${error.sqlMessage}`
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Lỗi server khi tải bài thi'
        });
    }
});


// ====================================================
// SUBMISSIONS
// ====================================================

// 🎯 TẠO SUBMISSION NGAY KHI BẮT ĐẦU LÀM BÀI
app.post('/api/submissions/start', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;
        const { quizId } = req.body;

        const [result] = await db.execute(
            `
            INSERT INTO quiz_submissions
            (user_id, quiz_id, score, correct_answers, total_questions, time_taken, tab_violation_count, submitted_at)
            VALUES (?, ?, 0, 0, 0, 0, 0, NULL)
            `,
            [userId, quizId]
        );

        return res.json({
            success: true,
            submissionId: result.insertId
        });

    } catch (err) {
        console.error('❌ Start submission error:', err);
        return res.status(500).json({ success: false });
    }
});

// 🎯 NỘP BÀI – UPDATE SUBMISSION ĐANG LÀM (CHUẨN DUY NHẤT)
app.post('/api/submissions/:quizId/submit', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;
        const quizId = req.params.quizId;
        const { submissionId, answers, time_taken } = req.body;

        if (!submissionId || !answers) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu submissionId hoặc answers'
            });
        }

        // 1️⃣ LẤY ĐÁP ÁN ĐÚNG
        const [rows] = await db.execute(`
            SELECT q.id AS question_id, a.id AS correct_answer_id
            FROM questions q
            JOIN answers a ON q.id = a.question_id
            WHERE q.quiz_id = ? AND a.is_correct = 1
        `, [quizId]);

        let correct_answers = 0;
        const total_questions = rows.length;

        for (const row of rows) {
            if (answers[row.question_id] == row.correct_answer_id) {
                correct_answers++;
            }
        }

        // 2️⃣ TÍNH ĐIỂM (THANG 10)
        const score = total_questions > 0
            ? Math.round((correct_answers / total_questions) * 10 * 100) / 100
            : 0;

        // 3️⃣ UPDATE SUBMISSION
        await db.execute(`
            UPDATE quiz_submissions
            SET
                score = ?,
                correct_answers = ?,
                total_questions = ?,
                time_taken = ?,
                submitted_at = NOW()
            WHERE id = ? AND user_id = ?
        `, [score, correct_answers, total_questions, time_taken || 0, submissionId, userId]);

        // 4️⃣ (OPTIONAL) LƯU CHI TIẾT CÂU TRẢ LỜI
        // - Xóa bản ghi cũ (nếu user submit lại)
        await db.execute(`DELETE FROM submission_answers WHERE submission_id = ?`, [submissionId]);

        for (const [questionId, selectedOptionId] of Object.entries(answers)) {
            await db.execute(`
                INSERT INTO submission_answers
                (submission_id, question_id, selected_option_id)
                VALUES (?, ?, ?)
            `, [submissionId, questionId, selectedOptionId]);
        }

        return res.json({
            success: true,
            submissionId,
            score,
            correct_answers,
            total_questions,
            time_taken: time_taken || 0
        });

    } catch (error) {
        console.error('❌ Submit error:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi server khi nộp bài'
        });
    }
});

// 🎯 GHI NHẬN VI PHẠM CHUYỂN TAB, Giám sát
app.post('/api/proctor/violation', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;
        const { quizId } = req.body;

        const [result] = await db.execute(`
            UPDATE quiz_submissions
            SET tab_violation_count = tab_violation_count + 1
            WHERE quiz_id = ?
              AND user_id = ?
              AND submitted_at IS NULL
            ORDER BY id DESC
            LIMIT 1
        `, [quizId, userId]);

        console.log('✅ Violation updated:', result.affectedRows);

        return res.json({ success: true });

    } catch (err) {
        console.error('❌ Proctor violation error:', err);
        return res.status(500).json({ success: false });
    }
});

// 🎯 ENDPOINT LẤY KẾT QUẢ CHI TIẾT BÀI LÀM - ĐÃ FIX
app.get('/api/submissions/:submissionId/results', ensureAuthenticated, async (req, res) => {
    try {
        const { submissionId } = req.params;
        const userId = req.user.id;

        const [submissionRows] = await db.execute(`
            SELECT * FROM quiz_submissions
            WHERE id = ? AND user_id = ?
        `, [submissionId, userId]);

        if (submissionRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy kết quả bài làm'
            });
        }

        const submission = submissionRows[0];

        const score = Number(submission.score) || 0;
        const correct_answers = Number(submission.correct_answers) || 0;
        const total_questions = Number(submission.total_questions) || 0;
        const time_taken = Number(submission.time_taken) || 0;

        const [quizRows] = await db.execute(`
            SELECT * FROM quizzes WHERE id = ?
        `, [submission.quiz_id]);

        if (quizRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy thông tin bài thi'
            });
        }

        const quiz = quizRows[0];

        const [questionRows] = await db.execute(`
            SELECT q.* FROM questions q
            WHERE q.quiz_id = ?
            ORDER BY q.id
        `, [submission.quiz_id]);

        const [userAnswerRows] = await db.execute(`
            SELECT sa.question_id, sa.selected_option_id, a.is_correct
            FROM submission_answers sa
            LEFT JOIN answers a ON sa.selected_option_id = a.id
            WHERE sa.submission_id = ?
        `, [submissionId]);

        const userAnswers = {};
        userAnswerRows.forEach(row => {
            userAnswers[row.question_id] = {
                selected_option_id: row.selected_option_id,
                is_correct: row.is_correct === 1
            };
        });

        const questionsWithOptions = await Promise.all(
            questionRows.map(async (question) => {
                const [optionRows] = await db.execute(`
                    SELECT * FROM answers
                    WHERE question_id = ?
                    ORDER BY id
                `, [question.id]);

                return {
                    ...question,
                    options: optionRows.map(opt => ({
                        ...opt,
                        is_correct: opt.is_correct === 1
                    }))
                };
            })
        );

        return res.json({
            success: true,
            data: {
                submission_id: submission.id,
                quiz_title: quiz.title,
                score,
                correct_answers,
                total_questions,
                time_taken,
                submitted_at: submission.submitted_at,
                questions: questionsWithOptions,
                user_answers: userAnswers
            }
        });

    } catch (error) {
        console.error("❌ Lỗi khi lấy kết quả chi tiết:", error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi server khi tải kết quả chi tiết: ' + error.message
        });
    }
});

// 🎯 ENDPOINT LẤY LỊCH SỬ BÀI LÀM CỦA USER
app.get('/api/user/submissions', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;

        const [submissionRows] = await db.execute(`
            SELECT
                qs.*,
                q.title as quiz_title,
                q.subject as quiz_subject
            FROM quiz_submissions qs
            LEFT JOIN quizzes q ON qs.quiz_id = q.id
            WHERE qs.user_id = ?
            ORDER BY qs.submitted_at DESC
            LIMIT 20
        `, [userId]);

        const processedSubmissions = submissionRows.map(sub => {
            const score = Number(sub.score) || 0;
            const correct_answers = Number(sub.correct_answers) || 0;
            const total_questions = Number(sub.total_questions) || 0;
            const time_taken = Number(sub.time_taken) || 0;

            return {
                id: sub.id,
                quiz_id: sub.quiz_id,
                quiz_title: sub.quiz_title,
                quiz_subject: sub.quiz_subject,
                score: parseFloat(score.toFixed(1)),
                correct_answers,
                total_questions,
                time_taken,
                submitted_at: sub.submitted_at
            };
        });

        return res.json({
            success: true,
            data: processedSubmissions
        });

    } catch (error) {
        console.error("❌ Lỗi khi lấy lịch sử bài làm:", error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi server khi tải lịch sử bài làm'
        });
    }
});

// ====================================================
// TEST / HEALTH
// ====================================================

// 🎯 ENDPOINT TẠO USER TEST (NẾU CẦN)
app.post('/api/auth/create-test-user', async (req, res) => {
    try {
        const studentPassHash = await bcrypt.hash('123456', 10);
        const teacherPassHash = await bcrypt.hash('123456', 10);

        const [resultStudent] = await db.execute(`
            INSERT INTO users (email, password_hash, full_name, role, created_at)
            VALUES (?, ?, ?, 'student', NOW())
        `, ['student@example.com', studentPassHash, 'Student Test']);

        const [resultTeacher] = await db.execute(`
            INSERT INTO users (email, password_hash, full_name, role, created_at)
            VALUES (?, ?, ?, 'general_user', NOW())
        `, ['teacher@example.com', teacherPassHash, 'Teacher Test']);

        return res.json({
            success: true,
            message: 'Tạo user test thành công',
            studentId: resultStudent.insertId,
            teacherId: resultTeacher.insertId
        });

    } catch (error) {
        console.error('Lỗi tạo user test:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi khi tạo user test'
        });
    }
});

// 🎯 ENDPOINT KIỂM TRA SỨC KHỎE SERVER
app.get('/api/health', (req, res) => {
    return res.json({
        success: true,
        message: 'Server is running healthy!',
        timestamp: new Date().toISOString()
    });
});

// 🎯 ENDPOINT KIỂM TRA API RESULTS CÓ TỒN TẠI KHÔNG
app.get('/api/test-results', ensureAuthenticated, (req, res) => {
    return res.json({
        success: true,
        message: 'API results endpoint is working!',
        user: req.user,
        timestamp: new Date().toISOString()
    });
});

app.get('/', (req, res) => {
    res.send('Server is running and listening for API requests.');
});

// 🎯 ENDPOINT XÓA ĐỀ THI
app.delete('/api/quizzes/:id', ensureAuthenticated, async (req, res) => {
    try {
        const quizId = req.params.id;
        const userId = req.user.id;

        console.log(`🗑️ User ${userId} yêu cầu xóa quiz ${quizId}`);

        // 1️⃣ Kiểm tra đề thi có tồn tại & có phải của user không
        const [quizRows] = await db.execute(
            `SELECT id, user_id FROM quizzes WHERE id = ?`,
            [quizId]
        );

        if (quizRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy đề thi'
            });
        }

        const quiz = quizRows[0];

        // 2️⃣ Chỉ cho phép người tạo xóa
        if (quiz.user_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Bạn không có quyền xóa đề thi này'
            });
        }

        // 3️⃣ XÓA CÁC DỮ LIỆU LIÊN QUAN (tránh lỗi khóa ngoại)
        await db.execute(`DELETE FROM submission_answers WHERE submission_id IN (
            SELECT id FROM quiz_submissions WHERE quiz_id = ?
        )`, [quizId]);

        await db.execute(`DELETE FROM quiz_submissions WHERE quiz_id = ?`, [quizId]);
        await db.execute(`DELETE FROM answers WHERE question_id IN (
            SELECT id FROM questions WHERE quiz_id = ?
        )`, [quizId]);

        await db.execute(`DELETE FROM questions WHERE quiz_id = ?`, [quizId]);
        await db.execute(`DELETE FROM quiz_class WHERE quiz_id = ?`, [quizId]);
        await db.execute(`DELETE FROM quiz_allowed_users WHERE quiz_id = ?`, [quizId]);

        // 4️⃣ XÓA ĐỀ THI
        await db.execute(`DELETE FROM quizzes WHERE id = ?`, [quizId]);

        console.log(`✅ Đã xóa thành công quiz ${quizId}`);

        res.json({
            success: true,
            message: 'Xóa đề thi thành công'
        });

    } catch (error) {
        console.error('❌ Lỗi khi xóa đề thi:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi xóa đề thi'
        });
    }
});

// Cấu hình Passport (đơn giản)
passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const [users] = await db.execute('SELECT * FROM users WHERE id = ?', [id]);
        if (users.length > 0) {
            done(null, users[0]);
        } else {
            done(new Error('User not found'), null);
        }
    } catch (error) {
        done(error, null);
    }
});
//1. API TẠO LỚP HỌC MỚI
app.post('/api/create-class', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;
        // Frontend gửi lên: { name, year, description } (khớp với CreateClassModal)
        const { name, year, description } = req.body; 

        if (!name) {
            return res.status(400).json({ success: false, message: "Tên lớp là bắt buộc" });
        }

        console.log(`🏫 User ${userId} đang tạo lớp: ${name}`);

        const sql = `
            INSERT INTO classes (teacher_id, name, school_year, description, created_at) 
            VALUES (?, ?, ?, ?, NOW())
        `;

        const [result] = await db.execute(sql, [
            userId, 
            name, 
            year || '2024-2025', 
            description || ''
        ]);

        res.json({ 
            success: true, 
            message: "Tạo lớp thành công!",
            data: { id: result.insertId }
        });

    } catch (error) {
        console.error("❌ Lỗi tạo lớp:", error);
        res.status(500).json({ success: false, message: "Lỗi server khi tạo lớp" });
    }
});

// 2. API LẤY DANH SÁCH LỚP CỦA GIÁO VIÊN
app.get('/api/classes/my-list', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;

        // Lấy danh sách lớp + Đếm số học sinh
        const sql = `
            SELECT 
                c.id, 
                c.name, 
                c.school_year, 
                c.description,
                COUNT(cm.student_id) as student_count 
            FROM classes c
            LEFT JOIN class_members cm ON c.id = cm.class_id
            WHERE c.teacher_id = ?
            GROUP BY c.id
            ORDER BY c.created_at DESC
        `;

        const [rows] = await db.execute(sql, [userId]);

        res.json({ 
            success: true, 
            data: rows 
        });

    } catch (error) {
        console.error("❌ Lỗi lấy danh sách lớp:", error);
        res.status(500).json({ success: false, message: "Lỗi server" });
    }
});

// 3. API LẤY CHI TIẾT LỚP HỌC + DANH SÁCH HỌC SINH (ĐÃ KHỚP DB)
app.get('/api/classes/:id', ensureAuthenticated, async (req, res) => {
    try {
        const classId = req.params.id;
        const userId = req.user.id;

        // A. Lấy thông tin lớp
        const [classRows] = await db.execute(
            `SELECT * FROM classes WHERE id = ? AND teacher_id = ?`, 
            [classId, userId]
        );

        if (classRows.length === 0) {
            return res.status(404).json({ success: false, message: "Lớp không tồn tại hoặc bạn không có quyền truy cập" });
        }

        // B. Lấy danh sách học sinh (SỬA query cho khớp tên cột DB)
        const [studentRows] = await db.execute(`
            SELECT 
                u.id, 
                u.full_name, 
                u.email, 
                u.avatar_url, 
                u.username AS student_code,  -- Lấy username làm mã sinh viên
                u.phone,                     -- Dùng cột 'phone' thay vì phone_number
                u.gender,
                cm.joined_at
            FROM users u
            JOIN class_members cm ON u.id = cm.student_id
            WHERE cm.class_id = ?
            ORDER BY u.full_name ASC
        `, [classId]);

        res.json({ 
            success: true, 
            classData: classRows[0],
            students: studentRows
        });

    } catch (error) {
        console.error("❌ Lỗi lấy chi tiết lớp:", error);
        res.status(500).json({ success: false, message: "Lỗi server" });
    }
});

// 4. API THÊM HỌC SINH VÀO LỚP (Theo Email)
app.post('/api/classes/:id/add-students', ensureAuthenticated, async (req, res) => {
    try {
        const classId = req.params.id;
        const { emails } = req.body; // Mảng emails: ['a@gmail.com', 'b@gmail.com']

        if (!emails || !Array.isArray(emails) || emails.length === 0) {
            return res.status(400).json({ success: false, message: "Danh sách email không hợp lệ" });
        }

        console.log(`➕ Đang thêm ${emails.length} học sinh vào lớp ${classId}`);

        // A. Tìm ID của các user dựa trên email (Tạo query động vì 'IN (?)' không chạy trực tiếp mảng trong execute)
        // Tạo chuỗi dấu hỏi: ?, ?, ?
        const placeholders = emails.map(() => '?').join(',');
        const [users] = await db.execute(
            `SELECT id, email FROM users WHERE email IN (${placeholders})`, 
            emails
        );

        if (users.length === 0) {
            return res.json({ success: false, message: "Không tìm thấy tài khoản nào khớp với danh sách email." });
        }

        // B. Thêm từng user vào lớp (Dùng vòng lặp để Insert Ignore)
        let addedCount = 0;
        for (const user of users) {
            const [result] = await db.execute(
                `INSERT IGNORE INTO class_members (class_id, student_id, joined_at) VALUES (?, ?, NOW())`,
                [classId, user.id]
            );
            if (result.affectedRows > 0) addedCount++;
        }

        res.json({ 
            success: true, 
            message: `Đã tìm thấy ${users.length} tài khoản. Thêm thành công ${addedCount} học sinh mới vào lớp.`,
            addedCount: addedCount
        });

    } catch (error) {
        console.error("❌ Lỗi thêm học sinh:", error);
        res.status(500).json({ success: false, message: "Lỗi server khi thêm học sinh" });
    }
});
// 5. API LẤY DANH SÁCH BÀI TẬP/ĐỀ THI ĐÃ GIAO CHO LỚP
app.get('/api/classes/:id/assignments', ensureAuthenticated, async (req, res) => {
    try {
        const classId = req.params.id;

        // Join bảng quiz_class với quizzes để lấy thông tin chi tiết
        const sql = `
            SELECT 
                q.id, 
                q.title, 
                q.type, 
                q.start_time, 
                q.end_time, 
                q.status,
                q.created_at,
                q.duration_minutes,
                (SELECT COUNT(*) FROM quiz_submissions qs 
                 JOIN class_members cm ON qs.user_id = cm.student_id 
                 WHERE qs.quiz_id = q.id AND cm.class_id = ?) as submitted_count
                
            FROM quizzes q
            JOIN quiz_class qc ON q.id = qc.quiz_id
            WHERE qc.class_id = ?
            ORDER BY q.created_at DESC
        `;

        const [rows] = await db.execute(sql, [classId, classId]);

        res.json({ 
            success: true, 
            data: rows 
        });

    } catch (error) {
        console.error("❌ Lỗi lấy danh sách bài tập của lớp:", error);
        res.status(500).json({ success: false, message: "Lỗi server" });
    }
});

// 6. API CẬP NHẬT THÔNG TIN SINH VIÊN (ĐÃ KHỚP DB)
app.put('/api/classes/:classId/students/:studentId', ensureAuthenticated, async (req, res) => {
    try {
        const { studentId } = req.params;
        // Frontend gửi lên student_code (là username), phone, gender...
        const { full_name, student_code, phone, gender, email } = req.body;

        // Cập nhật bảng users (Map student_code -> username, phone -> phone)
        await db.execute(`
            UPDATE users 
            SET full_name = ?, username = ?, phone = ?, gender = ?, email = ?
            WHERE id = ?
        `, [full_name, student_code, phone, gender, email, studentId]);

        res.json({ 
            success: true, 
            message: "Cập nhật thông tin thành công!" 
        });

    } catch (error) {
        console.error("❌ Lỗi cập nhật sinh viên:", error);
        res.status(500).json({ success: false, message: "Lỗi server khi cập nhật" });
    }
});
// 7. API XÓA SINH VIÊN KHỎI LỚP
app.delete('/api/classes/:classId/students/:studentId', ensureAuthenticated, async (req, res) => {
    try {
        const { classId, studentId } = req.params;

        // Chỉ xóa khỏi bảng class_members (không xóa tài khoản user gốc)
        const [result] = await db.execute(`
            DELETE FROM class_members 
            WHERE class_id = ? AND student_id = ?
        `, [classId, studentId]);

        if (result.affectedRows > 0) {
            res.json({ success: true, message: "Đã xóa học sinh khỏi lớp." });
        } else {
            res.status(404).json({ success: false, message: "Học sinh không tồn tại trong lớp này." });
        }

    } catch (error) {
        console.error("❌ Lỗi xóa sinh viên:", error);
        res.status(500).json({ success: false, message: "Lỗi server khi xóa" });
    }
});

// ===============================
// API LẤY LỚP SINH VIÊN THAM GIA
// ===============================
app.get('/api/user/my-classes', ensureAuthenticated, async (req, res) => {
    try {
        const userId = req.user.id;

        const sql = `
            SELECT 
                c.id AS class_id,
                c.name AS class_name,
                c.description,
                cm.joined_at AS added_at,
                'student' AS role
            FROM classes c
            JOIN class_members cm ON c.id = cm.class_id
            WHERE cm.student_id = ?
        `;

        const [rows] = await db.execute(sql, [userId]);

        res.json({
            success: true,
            data: rows
        });

    } catch (error) {
        console.error('❌ Lỗi API my-classes:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server'
        });
    }
});

// ===============================
// 🔐 KIỂM TRA MẬT KHẨU BÀI THI
// ===============================
app.post('/api/quizzes/check-access-password', ensureAuthenticated, async (req, res) => {
    try {
        const { quizId, password } = req.body;

        const [rows] = await db.execute(
            'SELECT access_password FROM quizzes WHERE id = ?',
            [quizId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy bài thi'
            });
        }

        const accessPassword = rows[0].access_password;

        // 🟢 Không có mật khẩu → cho vào luôn
        if (!accessPassword) {
            return res.json({ success: true });
        }

        // 🔴 Có mật khẩu → so sánh
        if (String(accessPassword) === String(password)) {
            return res.json({ success: true });
        }

        return res.status(401).json({
            success: false,
            message: 'Mật khẩu bài thi không đúng'
        });

    } catch (error) {
        console.error('❌ Check quiz password error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server'
        });
    }
});

// Thêm API này để lấy danh sách bài thi kèm trạng thái cho sinh viên
app.get('/api/student/class-quizzes/:classId', async (req, res) => {
    try {
        const { classId } = req.params;
        const userId = req.query.userId;

        const sql = `
    SELECT 
        q.id, 
        q.title, 
        q.type, 
        q.status, 
        q.duration_minutes,
        IF(qs.id IS NOT NULL, 1, 0) AS is_completed,
        qs.score AS user_score,
        qs.time_taken,
        qs.id AS submission_id -- QUAN TRỌNG: Lấy ID nộp bài để xem kết quả
    FROM quizzes q
    JOIN quiz_class qc ON q.id = qc.quiz_id
    LEFT JOIN quiz_submissions qs ON q.id = qs.quiz_id AND qs.user_id = ?
    WHERE qc.class_id = ?
`;
        const [results] = await db.query(sql, [userId, classId]);
        res.json({ success: true, data: results });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
});

 
// ----------------------------------------------------------
// START SERVER
// ----------------------------------------------------------
db.getConnection()
    .then(() => {
        console.log('✅ MySQL Database Connected Successfully!');
        app.listen(PORT, () => {
            console.log(`🚀 Server is running on port ${PORT}`);
            console.log(`🔍 Health check: http://localhost:${PORT}/api/health`);
            console.log(`🔍 Test results API: http://localhost:${PORT}/api/test-results`);
            console.log(`🔍 Debug user info: http://localhost:${PORT}/api/debug/user-info`);
            console.log(`🔍 User results API: http://localhost:${PORT}/api/user/results`);
        });
    })
    .catch((err) => {
        console.error('❌ Failed to connect to MySQL database:', err);
    });
