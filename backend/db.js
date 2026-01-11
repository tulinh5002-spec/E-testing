// backend/db.js
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: 'localhost', 
    user: 'root', // <-- THAY THẾ USER CỦA BẠN
    password: "",
    database: 'eduquiz_db', 
    // ...
});
// ...