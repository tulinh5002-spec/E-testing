// Bắt buộc: npm install mysql2
const mysql = require('mysql2');
require('dotenv').config();

// Tạo kết nối Pool dựa trên biến môi trường trong file .env
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '', 
    database: process.env.DB_NAME || 'eduquiz_db',
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 10000 // 10 giây
}).promise(); // Sử dụng promise-based API

// THÊM: Kiểm tra kết nối khi khởi động Server
pool.getConnection()
    .then(connection => {
        console.log("✅ Database Pool Connected Successfully!");
        connection.release(); // Giải phóng kết nối ngay sau khi kiểm tra
    })
    .catch(err => {
        console.error("❌ Database Connection FAILED:", err.code);
        console.error("Vui lòng kiểm tra: 1. MySQL Server có đang chạy không? 2. DB_USER/DB_PASSWORD trong .env có đúng không?");
    });

// Export pool để các route có thể sử dụng
module.exports = pool;