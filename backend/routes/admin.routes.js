const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs'); 
const passport = require('passport'); 
const LocalStrategy = require('passport-local').Strategy; 
const GoogleStrategy = require('passport-google-oauth20').Strategy; 

console.log("✅ Admin Routes Module Loaded Successfully.");

// Đảm bảo đường dẫn này đúng với file kết nối DB của bạn
const db = require('../config/db'); 

// -----------------------------------------------------------
// PASSPORT CONFIGURATION
// -----------------------------------------------------------

passport.serializeUser((user, done) => { done(null, user.id); });
passport.deserializeUser(async (id, done) => {
    try {
        const [rows] = await db.execute('SELECT * FROM users WHERE id = ?', [id]);
        if (rows.length > 0) {
            done(null, rows[0]);
        } else {
            done(null, false);
        }
    } catch (err) { done(err, null); }
});

// Local Strategy (Đăng nhập truyền thống)
passport.use(new LocalStrategy({ 
    usernameField: 'email', passwordField: 'password'
},
async (email, password, done) => {
    try {
        const [rows] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
        const user = rows.length > 0 ? rows[0] : null;

        if (!user || user.is_social) {
            return done(null, false, { message: 'Tài khoản không tồn tại hoặc đã đăng ký bằng Google.' });
        }
        
        const isMatch = await bcrypt.compare(password, user.password_hash);

        if (isMatch) { return done(null, user); } else {
            return done(null, false, { message: 'Mật khẩu không đúng.' });
        }
    } catch (error) {
        console.error("LỖI PASSPORT LOCAL:", error);
        return done(error);
    }
}));

// Google Strategy (Mặc định đăng ký social là 'student')
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    // Đảm bảo URL này khớp với Redirect URI trong Google Console: http://localhost:8081/api/admin/auth/google/callback
    callbackURL: '/api/admin/auth/google/callback', 
    passReqToCallback: true,
},
async (request, accessToken, refreshToken, profile, done) => {
    try {
        const email = profile.emails && profile.emails.length > 0 ? profile.emails[0].value : null;
        if (!email) { return done(null, false, { message: 'Không lấy được email từ Google.' }); }

        let [rows] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
        let user = rows.length > 0 ? rows[0] : null;

        if (user) { return done(null, user); } else {
            const insertSql = `INSERT INTO users (username, email, full_name, is_active, role, is_social) VALUES (?, ?, ?, ?, ?, ?)`;
            // Mặc định là 'student' cho đăng ký Google
            const role = 'student'; 
            const [result] = await db.execute(insertSql, [profile.id, email, profile.displayName, 1, role, 1]);
            
            if (result.affectedRows === 1) {
                [rows] = await db.execute('SELECT * FROM users WHERE id = ?', [result.insertId]);
                return done(null, rows[0]);
            } else {
                return done(new Error("Lỗi khi tạo tài khoản Google."), null);
            }
        }
    } catch (error) {
        console.error("LỖI PASSPORT GOOGLE:", error);
        return done(error, null);
    }
}));


// -----------------------------------------------------------
// AUTH ROUTES
// -----------------------------------------------------------

// ROUTE 1: Đăng nhập truyền thống (POST /api/admin/login)
router.post('/login', (req, res, next) => {
    passport.authenticate('local', (err, user, info) => {
        if (err) { return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi xác thực.' }); }
        if (!user) { return res.status(401).json({ success: false, message: info.message || 'Đăng nhập thất bại.' }); }
        
        req.logIn(user, (err) => {
            if (err) { return res.status(500).json({ success: false, message: 'Lỗi khi tạo session người dùng.' }); }
            
            // 🎯 LOGIC CHUYỂN HƯỚNG THEO 2 VAI TRÒ
            let redirectUrl = '/user/library'; // Mặc định là student
            
            // Nếu là general_user hoặc admin
            if (user.role === 'general_user' || user.role === 'admin') {
                redirectUrl = '/teacher/quiz-list'; 
            }
            
            return res.status(200).json({ 
                success: true, 
                message: 'Đăng nhập thành công!',
                user: { 
                    id: user.id, 
                    email: user.email, 
                    // ⭐️ FIX BỔ SUNG: full_name được trả về ngay khi đăng nhập
                    full_name: user.full_name || user.username || user.email,
                    role: user.role 
                },
                redirect: redirectUrl
            });
        });
    })(req, res, next);
});

// ROUTE 2: Bắt đầu đăng nhập Google (GET /api/admin/auth/google)
router.get('/auth/google',
  passport.authenticate('google', { 
    scope: ['profile', 'email'],
    prompt: 'select_account' // 🎯 FIX MỚI: Buộc Google hiển thị màn hình chọn tài khoản
  })
);

// ROUTE 3: Callback sau khi Google xác thực (FIXED LOGIC)
router.get('/auth/google/callback',
  passport.authenticate('google', { failureRedirect: 'http://localhost:3000/admin/login' }),
  (req, res) => {
    // 🎯 LOGIC CHUYỂN HƯỚNG THEO 2 VAI TRÒ SAU KHI GOOGLE XÁC THỰC
    let redirectUrl = 'http://localhost:3000/user/library'; // Mặc định là 'student'

    // Nếu là general_user hoặc admin
    if (req.user && (req.user.role === 'general_user' || req.user.role === 'admin')) {
        redirectUrl = 'http://localhost:3000/teacher/quiz-list';
    } 
    
    // Cuối cùng, chuyển hướng đến URL đã xác định
    res.redirect(redirectUrl); 
  }
);


// -----------------------------------------------------------
// REGISTER ROUTE (POST /api/admin/register)
// -----------------------------------------------------------
router.post('/register', async (req, res) => {
    const { fullName, email, password, role } = req.body;
    const username = email; 

    if (!fullName || !email || !password || !role) {
        return res.status(400).json({ success: false, message: "Vui lòng điền đầy đủ các trường bắt buộc." });
    }
    
    // 🎯 CHỈ CHO PHÉP ĐĂNG KÝ VỚI 3 VAI TRÒ NÀY
    const allowedRoles = ['student', 'general_user', 'admin']; 
    if (!allowedRoles.includes(role)) {
        return res.status(400).json({ success: false, message: `Vai trò người dùng không hợp lệ. Vui lòng chọn một trong: ${allowedRoles.join(', ')}` });
    }

    try {
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);
        
        const insertSql = `INSERT INTO users (username, email, password_hash, full_name, is_active, role) VALUES (?, ?, ?, ?, ?, ?)`;
        const [result] = await db.execute(insertSql, [username, email, passwordHash, fullName, 1, role]);
            
        if (result.affectedRows === 1) {
            return res.status(201).json({ success: true, message: "Đăng ký thành công!" });
        } else {
            throw new Error("Không thể chèn dữ liệu vào cơ sở dữ liệu.");
        }

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY' || error.errno === 1062) {
             return res.status(409).json({ success: false, message: "Email hoặc Tên đăng nhập đã được sử dụng." });
        }
        console.error("LỖI DB KHI ĐĂNG KÝ (500 ERROR):", error.message || error);
        return res.status(500).json({ success: false, message: "Đã xảy ra lỗi Server khi xử lý đăng ký." });
    }
});

module.exports = router;