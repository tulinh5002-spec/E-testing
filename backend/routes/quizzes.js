// backend/routes/quizzes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Middleware xác thực
const ensureAuthenticated = (req, res, next) => {
    if (req.isAuthenticated()) {
        return next();
    }
    return res.status(401).json({ success: false, message: 'Unauthorized' });
};

// GET /api/quizzes/my-list
// Lấy danh sách đề thi của user (Hỗ trợ lọc theo type và tìm kiếm)
router.get('/my-list', ensureAuthenticated, async (req, res) => {
    const userId = req.user.id;
    const searchTerm = req.query.search || '';
    const typeFilter = req.query.type; 

    try {
        console.log(`🚀 [API] Đang lấy danh sách cho User: ${userId} | Chế độ lọc: ${typeFilter || 'EXAM (Không phải bài tập)'}`);

        let sql = `
            SELECT 
                q.id, q.title, q.status, q.type, q.duration_minutes, q.created_at,
                COUNT(DISTINCT qs.user_id) as attempt_count,
                (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) as question_count
            FROM quizzes q
            LEFT JOIN quiz_submissions qs ON q.id = qs.quiz_id
            WHERE q.user_id = ? 
            AND q.title LIKE ?
        `;

        const params = [userId, `%${searchTerm}%`];

        // 🔥 LOGIC LỌC CHUẨN XÁC
        if (typeFilter === 'practice') {
            // Trường hợp 1: Lấy BÀI TẬP
            sql += ` AND q.type = 'practice'`;
        } else {
            // Trường hợp 2: Lấy ĐỀ THI (Exam, Mock, Test HOẶC NULL)
            // Quan trọng: Phải thêm điều kiện OR IS NULL đề phòng trường hợp cột type chưa có dữ liệu hoặc lỗi so sánh
            sql += ` AND (q.type != 'practice' OR q.type IS NULL)`;
        }

        sql += ` GROUP BY q.id ORDER BY q.created_at DESC`;

        const [rows] = await db.execute(sql, params);

        const formattedQuizzes = rows.map(quiz => ({
            id: quiz.id,
            title: quiz.title,
            questions: quiz.question_count || 0,
            attempts_used: Number(quiz.attempt_count) || 0, 
            status: quiz.status,
            type: quiz.type, 
            duration_minutes: quiz.duration_minutes || 60,
            created_at: quiz.created_at
        }));

        return res.json({ success: true, data: formattedQuizzes });

    } catch (error) {
        console.error("Lỗi lấy danh sách:", error);
        return res.status(500).json({ success: false, message: 'Lỗi server.' });
    }
});

// GET /api/quizzes/discovery/list - Lấy danh sách đề thi công khai để khám phá
router.get('/discovery/list', ensureAuthenticated, async (req, res) => {
    const searchTerm = req.query.search || '';
    const filterLevel = req.query.level || 'All';

    try {
        let sql = `
            SELECT 
                q.id, 
                q.title, 
                q.level,
                q.duration_minutes,
                q.created_at,
                u.full_name as author,
                (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) as questions
            FROM quizzes q
            LEFT JOIN users u ON q.user_id = u.id
            WHERE q.visibility = 'public' AND q.status = 'published'
        `;

        const params = [];

        if (searchTerm) {
            sql += ` AND (q.title LIKE ? OR u.full_name LIKE ?)`;
            params.push(`%${searchTerm}%`, `%${searchTerm}%`);
        }

        if (filterLevel !== 'All') {
            sql += ` AND q.level = ?`;
            params.push(filterLevel);
        }

        sql += ` ORDER BY q.created_at DESC`;

        const [rows] = await db.execute(sql, params);

        return res.json({ 
            success: true, 
            data: rows.map(quiz => ({
                id: quiz.id,
                title: quiz.title,
                level: quiz.level,
                duration_minutes: quiz.duration_minutes || 60,
                author: quiz.author || 'Hệ thống',
                questions: quiz.questions || 0,
                created_at: quiz.created_at
            }))
        });

    } catch (error) {
        console.error("Lỗi khi truy vấn đề thi khám phá:", error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi tải dữ liệu.' });
    }
});

// GET /api/quizzes/:quizId/take - Lấy chi tiết đề thi để làm bài
router.get('/:quizId/take', ensureAuthenticated, async (req, res) => {
    const quizId = req.params.quizId;
    const userId = req.user.id;

    try {
        // 1. Lấy thông tin quizattempts
        const quizSql = `
            SELECT id, title, duration_minutes, level, status
            FROM quizzes 
            WHERE id = ? AND (user_id = ? OR visibility = 'public' OR status = 'published')
        `;

        const [quizRows] = await db.execute(quizSql, [quizId, userId]);

        if (quizRows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Không tìm thấy đề thi hoặc không có quyền truy cập' 
            });
        }

        const quiz = quizRows[0];

        // 2. Lấy danh sách câu hỏi
        const questionsSql = `
            SELECT id, content, question_type, points
            FROM questions 
            WHERE quiz_id = ?
            ORDER BY id
        `;

        const [questionRows] = await db.execute(questionsSql, [quizId]);

        // 3. Lấy đáp án cho từng câu hỏi
        const questionsWithOptions = await Promise.all(
            questionRows.map(async (question) => {
                const optionsSql = `
                    SELECT id, content, is_correct
                    FROM answers 
                    WHERE question_id = ?
                    ORDER BY id
                `;

                const [optionRows] = await db.execute(optionsSql, [question.id]);

                return {
                    ...question,
                    options: optionRows.map(option => ({
                        id: option.id,
                        content: option.content,
                        is_correct: option.is_correct
                    }))
                };
            })
        );

        res.json({
            success: true,
            data: {
                quiz: {
                    id: quiz.id,
                    title: quiz.title,
                    duration_minutes: quiz.duration_minutes || 60,
                    level: quiz.level,
                    status: quiz.status
                },
                questions: questionsWithOptions
            }
        });

    } catch (error) {
        console.error("Lỗi khi lấy chi tiết đề thi:", error);
        res.status(500).json({ 
            success: false, 
            message: 'Lỗi server khi tải chi tiết đề thi' 
        });
    }
});

// POST /api/quizzes - Tạo đề thi mới
router.post('/', ensureAuthenticated, async (req, res) => {
    const userId = req.user.id;
    // 1. Lấy biến 'type' từ req.body
    const { title, level, visibility, status, duration_minutes, questions, type } = req.body;

    console.log("📥 Nhận request tạo đề thi:", { 
        title, level, visibility, status, duration_minutes, type, // Log type để kiểm tra
        questionsCount: questions?.length 
    });

    // Validate dữ liệu
    if (!title || !level) {
        return res.status(400).json({ 
            success: false, 
            message: 'Thiếu thông tin bắt buộc: title và level' 
        });
    }

    if (!questions || questions.length === 0) {
        return res.status(400).json({ 
            success: false, 
            message: 'Đề thi phải có ít nhất 1 câu hỏi' 
        });
    }

    if (duration_minutes && (duration_minutes < 1 || duration_minutes > 300)) {
        return res.status(400).json({ 
            success: false, 
            message: 'Thời lượng phải từ 1 đến 300 phút' 
        });
    }

    const connection = await db.getConnection();
    
    try {
        await connection.beginTransaction();

        // 2. Xác định loại đề thi (mặc định là 'practice' nếu không có)
        // Lưu ý: Nếu muốn mặc định là 'exam', sửa thành: const finalType = type || 'exam';
        const finalType = type || 'practice'; 

        // 3. Tạo quiz mới (Đã thêm cột `type` vào câu lệnh SQL)
        const quizSql = `
            INSERT INTO quizzes (user_id, title, level, type, visibility, status, duration_minutes, created_at, updated_at) 
            VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
        `;
        
        // 4. Truyền tham số vào mảng (Đảm bảo đủ 7 tham số khớp với 7 dấu ?)
        const [quizResult] = await connection.execute(quizSql, [
            userId, 
            title, 
            level,
            finalType, // <--- Tham số thứ 4: type
            visibility || 'public',
            status || 'published',
            duration_minutes || 60
        ]);
        
        const quizId = quizResult.insertId;
        console.log(`✅ Đã tạo quiz với ID: ${quizId}, Type: ${finalType}, Status: ${status}`);

        // 5. Thêm các câu hỏi
        for (let i = 0; i < questions.length; i++) {
            const question = questions[i];
            const questionSql = `
                INSERT INTO questions (quiz_id, content, question_type, points, created_at) 
                VALUES (?, ?, 'single_choice', 1, NOW())
            `;
            
            const [questionResult] = await connection.execute(questionSql, [
                quizId, 
                question.content
            ]);
            
            const questionId = questionResult.insertId;

            // 6. Thêm các đáp án
for (let j = 0; j < question.answers.length; j++) {
                const answer = question.answers[j];
                const answerSql = `
                    INSERT INTO answers (question_id, content, is_correct, created_at) 
                    VALUES (?, ?, ?, NOW())
                `;
                
                await connection.execute(answerSql, [
                    questionId, 
                    answer.content, 
                    answer.isCorrect ? 1 : 0
                ]);
            }
            
            // console.log(`✅ Đã thêm câu hỏi ${i + 1}`); // Bỏ comment nếu muốn log chi tiết
        }

        await connection.commit();
        
        console.log(`🎉 Tạo đề thi thành công! Quiz ID: ${quizId}`);
        
        res.json({ 
            success: true, 
            message: 'Tạo đề thi thành công',
            data: { quizId: quizId }
        });

    } catch (error) {
        await connection.rollback();
        console.error("❌ Lỗi khi tạo đề thi:", error);
        res.status(500).json({ 
            success: false, 
            message: 'Lỗi server khi tạo đề thi: ' + error.message 
        });
    } finally {
        connection.release();
    }
});

// POST /api/quizzes/create-quiz - Route dự phòng
router.post('/create-quiz', ensureAuthenticated, async (req, res) => {
    console.log("📥 Nhận request tại /create-quiz (dự phòng)");
    req.url = '/';
    req.method = 'POST';
    router.handle(req, res);
});

// PUT /api/quizzes/:quizId - Cập nhật đề thi
router.put("/:quizId", ensureAuthenticated, async (req, res) => {
    const quizId = req.params.quizId;
    const userId = req.user.id;

    // 1. Nhận thêm các biến mới từ Frontend
    let {
        title,
        duration,
        attempts,
        password,
        startDate,
        endDate,
        assignType,
        assignTarget,
        studentEmails,
        status,
        // 👇 CÁC TRƯỜNG MỚI
        is_proctored,
        shuffle_questions,
        shuffle_answers
    } = req.body;

    console.log("📥 PAYLOAD UPDATE QUIZ:", req.body);

    // Hàm tránh undefined -> chuyển sang null
    const safe = (v) => (v === undefined || v === "" ? null : v);

    // Convert datetime-local → MySQL DATETIME
    const formatDateTime = (value) => {
        if (!value) return null;
        return value.replace("T", " ") + ":00";
    };

    const start_time = formatDateTime(startDate);
    const end_time = formatDateTime(endDate);

    // Mapping visibility
    let visibility = "public";
    if (assignType === "class") visibility = "class";
    if (assignType === "student") visibility = "restricted";

    const duration_minutes = duration ?? 60;
    const attempts_allowed = attempts ?? 1;

    try {
        // 1. Kiểm tra quyền sở hữu quiz
        const checkSql = `SELECT id FROM quizzes WHERE id = ? AND user_id = ?`;
        const [checkRows] = await db.execute(checkSql, [quizId, userId]);

        if (checkRows.length === 0) {
            return res.status(403).json({
                success: false,
                message: "Không có quyền chỉnh sửa đề thi này"
            });
        }

        // 2. Update bảng quizzes (Đã thêm 3 cột mới)
        const updateSql = `
            UPDATE quizzes 
            SET 
                title = ?, 
                visibility = ?, 
                status = ?, 
                duration_minutes = ?, 
                attempts_allowed = ?, 
                access_password = ?, 
                start_time = ?, 
                end_time = ?, 

                -- 👇 CẬP NHẬT 3 CỘT MỚI
                is_proctored = ?,
                shuffle_questions = ?,
                shuffle_answers = ?,

                updated_at = NOW()
            WHERE id = ? AND user_id = ?
        `;

        await db.execute(updateSql, [
            safe(title),
            safe(visibility),
            safe(status),
            safe(duration_minutes),
            safe(attempts_allowed),
            safe(password),
            safe(start_time),
            safe(end_time),

            // 👇 Convert Boolean (true/false) sang TINYINT (1/0)
            is_proctored ? 1 : 0,
            shuffle_questions ? 1 : 0,
            shuffle_answers ? 1 : 0,

            quizId,
            userId
        ]);

        console.log("✅ Cập nhật bảng quizzes thành công!");

        // 3. Xóa phân quyền cũ (Logic giữ nguyên)
        await db.execute(`DELETE FROM quiz_class WHERE quiz_id = ?`, [quizId]);
        await db.execute(`DELETE FROM quiz_allowed_users WHERE quiz_id = ?`, [quizId]);

        // 4. Nếu giao theo lớp (Logic giữ nguyên)
        if (assignType === "class" && assignTarget) {
            await db.execute(
                `INSERT INTO quiz_class (quiz_id, class_id) VALUES (?, ?)`,
                [quizId, assignTarget]
            );
            console.log("📌 Giao đề cho lớp:", assignTarget);
        }

        // 5. Nếu giao theo học sinh (Logic giữ nguyên)
        if (assignType === "student" && Array.isArray(studentEmails)) {
            for (let email of studentEmails) {
                const [u] = await db.execute(
                    `SELECT id FROM users WHERE email = ? LIMIT 1`,
                    [email]
                );

                if (u.length > 0) {
                    await db.execute(
                        `INSERT INTO quiz_allowed_users (quiz_id, user_id) VALUES (?, ?)`,
                        [quizId, u[0].id]
                    );
                    console.log("📌 Thêm quyền cho học sinh:", email);
                }
            }
        }

        return res.json({
            success: true,
            message: "Cập nhật đề thi thành công!"
        });

    } catch (error) {
        console.error("❌ Lỗi khi cập nhật đề thi:", error);
        return res.status(500).json({
            success: false,
            message: "Lỗi server khi cập nhật đề thi",
            error: error.message
        });
    }
});

// Lấy danh sách người đã thi (Kèm thông tin User)
router.get('/:quizId/submissions', ensureAuthenticated, async (req, res) => {
    const quizId = req.params.quizId;

    try {
        console.log(`🔍 Đang lấy danh sách bài nộp cho Quiz ID: ${quizId}`);

        // SQL: Join bảng quiz_submissions với bảng users
        // Lấy full_name và email (Không lấy avatar vì bảng users không có)
        const sql = `
            SELECT 
                qs.id, 
                qs.score, 
                qs.time_taken, 
                qs.submitted_at,
                u.full_name, 
                u.email
            FROM quiz_submissions qs
            LEFT JOIN users u ON qs.user_id = u.id 
            WHERE qs.quiz_id = ?
            ORDER BY qs.submitted_at DESC
        `;

        const [rows] = await db.execute(sql, [quizId]);

        console.log(`✅ Tìm thấy ${rows.length} bài nộp.`);

        res.json({
            success: true,
            data: rows
        });

    } catch (error) {
        console.error("❌ Lỗi lấy danh sách bài làm:", error);
        res.status(500).json({ 
            success: false, 
            message: "Lỗi server khi tải danh sách bài làm" 
        });
    }
});

// Lấy chi tiết bài làm (điểm, câu trả lời) của một lượt thi cụ thể
router.get('/submissions/:submissionId/detail', ensureAuthenticated, async (req, res) => {
    const submissionId = req.params.submissionId;

    try {
        // 1. Lấy thông tin chung của bài làm (Điểm, thời gian, User info)
        // 🟢 ĐÃ SỬA: Thêm qs.tab_violation_count vào SELECT
        const submissionSql = `
            SELECT 
                qs.id, qs.score, qs.time_taken, qs.submitted_at, qs.correct_answers, qs.total_questions,
                qs.tab_violation_count, 
                u.full_name, u.email,
                q.title as quiz_title
            FROM quiz_submissions qs
            JOIN users u ON qs.user_id = u.id
            JOIN quizzes q ON qs.quiz_id = q.id
            WHERE qs.id = ?
        `;
        const [submissionRows] = await db.execute(submissionSql, [submissionId]);

        if (submissionRows.length === 0) {
            return res.status(404).json({ success: false, message: "Không tìm thấy bài làm" });
        }
        
        const submission = submissionRows[0];

        // Đảm bảo tab_violation_count là số (phòng trường hợp null)
        submission.tab_violation_count = Number(submission.tab_violation_count) || 0;

        // 2. Lấy danh sách câu hỏi và câu trả lời của học sinh
        // Join 3 bảng: questions (nội dung câu hỏi) -> answers (đáp án đúng/sai) -> submission_answers (học sinh chọn gì)
        const detailsSql = `
            SELECT 
                q.id as question_id, 
                q.content as question_content, 
                q.points,
                a.id as option_id,
                a.content as option_content,
                a.is_correct,
                (CASE WHEN sa.selected_option_id = a.id THEN 1 ELSE 0 END) as is_selected
            FROM questions q
            JOIN answers a ON q.id = a.question_id
            LEFT JOIN submission_answers sa ON sa.question_id = q.id AND sa.submission_id = ?
            WHERE q.quiz_id = (SELECT quiz_id FROM quiz_submissions WHERE id = ?)
            ORDER BY q.id, a.id
        `;

        const [detailRows] = await db.execute(detailsSql, [submissionId, submissionId]);

        // Group dữ liệu: Gom các options vào từng câu hỏi
        const questionsMap = {};
        detailRows.forEach(row => {
            if (!questionsMap[row.question_id]) {
                questionsMap[row.question_id] = {
                    id: row.question_id,
                    content: row.question_content,
                    points: row.points,
                    options: []
                };
            }
            questionsMap[row.question_id].options.push({
                id: row.option_id,
                content: row.option_content,
                is_correct: row.is_correct === 1,
                is_selected: row.is_selected === 1
            });
        });
res.json({
            success: true,
            data: {
                submission: submission, // Lúc này submission đã có tab_violation_count
                questions: Object.values(questionsMap)
            }
        });

    } catch (error) {
        console.error("❌ Lỗi lấy chi tiết bài làm:", error);
        res.status(500).json({ success: false, message: "Lỗi server" });
    }
});

// GET /api/quizzes/:quizId/statistics - Lấy dữ liệu thống kê cho đề thi
router.get('/:quizId/statistics', ensureAuthenticated, async (req, res) => {
    const quizId = req.params.quizId;

    try {
        console.log(`📊 Đang lấy thống kê cho Quiz ID: ${quizId}`);

        // 1. Lấy thông tin chung của Quiz
        const [quizRows] = await db.execute(
            `SELECT title FROM quizzes WHERE id = ?`, 
            [quizId]
        );
        if (quizRows.length === 0) return res.status(404).json({ success: false, message: 'Quiz not found' });
        const quizTitle = quizRows[0].title;

        // 2. Lấy danh sách điểm số (Chỉ lấy điểm cao nhất của mỗi user nếu thi nhiều lần)
        const [submissions] = await db.execute(`
            SELECT 
                qs.user_id, 
                MAX(qs.score) as score, 
                u.full_name, 
                u.email,
                u.dob -- Ngày sinh (nếu có)
            FROM quiz_submissions qs
            LEFT JOIN users u ON qs.user_id = u.id
            WHERE qs.quiz_id = ?
            GROUP BY qs.user_id
        `, [quizId]);

        const totalStudents = submissions.length;
        if (totalStudents === 0) {
            return res.json({ success: true, data: { quizTitle, totalStudents: 0 } });
        }

        // 3. Tính toán thống kê
        const scores = submissions.map(s => Number(s.score));
        const avgScore = scores.reduce((a, b) => a + b, 0) / totalStudents;

        // Đếm số lượng đạt (<5 là rớt, >=5 là đậu - ví dụ)
        const passedCount = scores.filter(s => s >= 5).length;
        const failedCount = totalStudents - passedCount;

        // Tìm mốc điểm phổ biến nhất (Mode)
        const scoreFrequency = {};
        let maxFreq = 0;
        let modeScore = null;
        scores.forEach(s => {
            const rounded = Math.round(s); // Làm tròn để tìm mode dễ hơn
            scoreFrequency[rounded] = (scoreFrequency[rounded] || 0) + 1;
            if (scoreFrequency[rounded] > maxFreq) {
                maxFreq = scoreFrequency[rounded];
                modeScore = rounded;
            }
        });

        // 4. Tạo dữ liệu cho biểu đồ phổ điểm (Histogram 11 cột: <1, <2 ... <=10)
        const spectrum = new Array(11).fill(0); 
        scores.forEach(s => {
            const floorScore = Math.floor(s);
            if (s === 10) spectrum[10]++;
            else spectrum[floorScore]++;
        });

        res.json({
            success: true,
            data: {
                quizTitle,
                totalStudents,
                avgScore: avgScore.toFixed(2),
                passedCount,
                failedCount,
                modeScore,
                spectrum, // Mảng dữ liệu cho biểu đồ
                detailList: submissions // Danh sách chi tiết cho bảng điểm
            }
        });

    } catch (error) {
        console.error("❌ Lỗi lấy thống kê:", error);
        res.status(500).json({ success: false, message: "Lỗi server" });
    }
});

// GET /api/quizzes/:quizId/leaderboard - Lấy bảng xếp hạng
router.get('/:quizId/leaderboard', ensureAuthenticated, async (req, res) => {
    const quizId = req.params.quizId;

    try {
        console.log(`🏆 Đang lấy bảng xếp hạng cho Quiz ID: ${quizId}`);

        // 1. Lấy thông tin Quiz
        const [quiz] = await db.execute('SELECT title FROM quizzes WHERE id = ?', [quizId]);

        // 2. Lấy danh sách xếp hạng
        // Logic: Lấy điểm cao nhất của mỗi user, nếu điểm bằng nhau thì lấy thời gian làm bài thấp nhất của lần đạt điểm đó
        const sql = `
            SELECT 
                u.full_name, 
                u.email,
                qs.score,
                qs.time_taken,
                qs.submitted_at
            FROM quiz_submissions qs
            JOIN users u ON qs.user_id = u.id
            WHERE qs.quiz_id = ?
            AND qs.score = (
                SELECT MAX(score) 
                FROM quiz_submissions 
                WHERE quiz_id = qs.quiz_id AND user_id = qs.user_id
            )
            GROUP BY qs.user_id 
            ORDER BY qs.score DESC, qs.time_taken ASC
            LIMIT 50
        `;

        const [rows] = await db.execute(sql, [quizId]);

        res.json({
            success: true,
            data: {
                quizTitle: quiz[0]?.title || "Đề thi",
                leaderboard: rows
            }
        });

    } catch (error) {
        console.error("❌ Lỗi lấy bảng xếp hạng:", error);
        res.status(500).json({ success: false, message: "Lỗi server" });
    }
});

// DELETE /api/quizzes/:quizId - Xóa đề thi
router.delete('/:quizId', ensureAuthenticated, async (req, res) => {
    const quizId = req.params.quizId;
    const userId = req.user.id;

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        // Kiểm tra quyền sở hữu
        const checkSql = `SELECT id FROM quizzes WHERE id = ? AND user_id = ?`;
        const [checkRows] = await connection.execute(checkSql, [quizId, userId]);

        if (checkRows.length === 0) {
            await connection.rollback();
            return res.status(403).json({ 
                success: false, 
                message: 'Không có quyền xóa đề thi này' 
            });
        }

        // Xóa các đáp án
        const deleteAnswersSql = `
            DELETE answers FROM answers 
            INNER JOIN questions ON answers.question_id = questions.id 
            WHERE questions.quiz_id = ?
        `;
        await connection.execute(deleteAnswersSql, [quizId]);

        // Xóa các câu hỏi
        const deleteQuestionsSql = `DELETE FROM questions WHERE quiz_id = ?`;
        await connection.execute(deleteQuestionsSql, [quizId]);

        // Xóa đề thi
        const deleteQuizSql = `DELETE FROM quizzes WHERE id = ?`;
        await connection.execute(deleteQuizSql, [quizId]);

        await connection.commit();

        res.json({ 
            success: true, 
            message: 'Xóa đề thi thành công' 
        });

    } catch (error) {
        await connection.rollback();
        console.error("Lỗi khi xóa đề thi:", error);
        res.status(500).json({ 
            success: false, 
            message: 'Lỗi server khi xóa đề thi' 
        });
    } finally {
        connection.release();
    }
});

module.exports = router;
