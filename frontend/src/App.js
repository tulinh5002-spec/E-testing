// frontend/src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

// 1. IMPORT component AdminLogin
import AdminLogin from './components/AdminLogin'; 
// 2. IMPORT component AdminRegister 
import AdminRegister from './components/AdminRegister'; 

import QuizDiscovery from './components/QuizDiscovery';
import DiscoveryPage from './components/DiscoveryPage';
import QuizTake from './components/QuizTake'; 
import QuizResults from './components/QuizResults'; 
import UserProfilePage from './components/UserProfilePage';
// import TeacherProfilePage from './pages/TeacherProfilePage';

import './assets/styles/style.css';

import Home from './pages/Home';
import Onboarding from './pages/Onboarding';

// TEACHER PAGES
import QuizList from './pages/QuizList';
import QuizDetail from './pages/QuizDetail';
import QuizSettings from './pages/QuizSettings';
import CreateQuizText from './pages/CreateQuizText';
import CreateQuizEditor from './pages/CreateQuizEditor';
import ClassList from './pages/ClassList';
import ClassDetail from './pages/ClassDetail';
import SubmissionDetail from './pages/SubmissionDetail';
import QuizStatistics from './pages/QuizStatistics';
import QuizLeaderboard from './pages/QuizLeaderboard';
import ExerciseList from './pages/ExerciseList';
import TeacherProfilePage from './pages/TeacherProfilePage';


// SHARED / USER COMPONENTS
import RecentQuizzesPage from './components/RecentQuizzesPage';
import DashboardLayout from './components/DashboardLayout'; 
import UserResults from './components/UserResults';
import ForgotPassword from './components/ForgotPassword';
import MyClassPage from './components/MyClassPage';
import ClassAssignmentsPage from './components/ClassAssignmentsPage';


function App() {
  return (
    <Router>
      <Routes>
        {/* Đường dẫn mặc định (Trang chủ) */}
        <Route path="/" element={<Home />} />

        {/* ✅ ĐƯỜNG DẪN ĐĂNG NHẬP: /login */}
        <Route path="/login" element={<AdminLogin />} />

        {/* Đường dẫn Đăng ký */}
        <Route path="/register" element={<AdminRegister />} />

        {/* Quên mật khẩu */}
        <Route path="/forgot-password" element={<ForgotPassword />} />

        <Route path="/onboarding" element={<Onboarding />} />

        {/* 1. ROUTE DÀNH CHO GIÁO VIÊN */}
        {/* <Route path="/teacher/profile" element={<TeacherProfilePage />} /> */}
        <Route path="/teacher/quiz-list" element={<QuizList />} />
        <Route path="/quiz/detail/:id" element={<QuizDetail />} />
        <Route path="/create-quiz/text" element={<CreateQuizText />} />
        <Route path="/create-quiz/editor" element={<CreateQuizEditor />} />
        <Route path="/quiz/settings/:id" element={<QuizSettings />} />
        <Route path="/teacher/class-list" element={<ClassList />} />
        <Route path="/class/detail/:id" element={<ClassDetail />} />
        <Route path="/submission/:id" element={<SubmissionDetail />} />
        {/* thống kê */}
        <Route path="/quiz/statistics/:id" element={<QuizStatistics />} />
        {/* bảng xếp hạng  */}
        <Route path="/quiz/leaderboard/:id" element={<QuizLeaderboard />} />
        {/* bài tập  */}
        <Route path="/teacher/exercises" element={<ExerciseList />} />
        <Route path="/teacher/profile" element={<TeacherProfilePage />} />

        {/* 2. ROUTE DÀNH CHO HỌC SINH/SINH VIÊN */}
        <Route path="/user/library" element={<QuizDiscovery />} />
        <Route path="/user/discover" element={<DiscoveryPage />} />

        {/* ⭐️ FIX LỖI: THÊM ROUTE ĐÚNG /quiz/take/:quizId */}
        <Route path="/quiz/take/:quizId" element={<QuizTake />} />

        {/* ⭐️ FIX LỖI: THÊM ROUTE CHO TRANG KẾT QUẢ CHI TIẾT */}
        <Route path="/quiz/results/:submissionId" element={<QuizResults />} />

        <Route path="/user/profile" element={<UserProfilePage />} />
        <Route path="/user/recent" element={<RecentQuizzesPage />} />

        <Route 
          path="/user/results" 
          element={
            <DashboardLayout>
              <UserResults /> 
            </DashboardLayout>
          } 
        />

        {/* ⭐️ THÊM ROUTE CHO LỚP CỦA TÔI */}
        <Route 
          path="/user/myclass" 
          element={
            <DashboardLayout>
              <MyClassPage />
            </DashboardLayout>
          } 
        />
        <Route path="/classes/:classId/assignments" element={<ClassAssignmentsPage />} />

      </Routes>
    </Router>
  );
}

export default App;
