import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import SignUp from "./pages/SignUp";
import LogIn from "./pages/LogIn";
import LoggedInRoutes from "./components/LoggedInRoutes";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./components/DashboardLayout";
import TeacherDashboard from "./pages/TeacherDashboard";
import QuizEditor from "./pages/QuizEditor";
import QuizAnalytics from "./pages/QuizAnalytics";
import PublicQuizLanding from "./pages/PublicQuizLanding";
import PublicQuizTake from "./pages/PublicQuizTake";
import PublicQuizResult from "./pages/PublicQuizResult";
import { useSelector } from "react-redux";

// New real-time quiz pages (Keeping specific legacy ones if needed, but per plan removing deprecated ones)
// We are removing Socket.io so SocketProvider is also gone?
// The backend had Socket.io removed. Frontend should too.
// Removed SocketProvider use.

function App() {
  const { user } = useSelector((state) => state.auth);

  return (
    <div>
      <Routes>
        {/* Public / Landing */}
        <Route
          path="/"
          element={
            <LoggedInRoutes>
              <Home />
            </LoggedInRoutes>
          }
        />

        {/* Auth */}
        <Route path="/login" element={<LogIn />} />
        <Route path="/signup" element={<SignUp />} />

        {/* Teacher Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <TeacherDashboard />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/create-quiz"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <QuizEditor />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/edit-quiz/:id"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <QuizEditor />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics/:id"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <QuizAnalytics />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        {/* Public Student Routes */}
        <Route path="/quiz/public/:id" element={<PublicQuizLanding />} />
        <Route path="/q/:id/take" element={<PublicQuizTake />} />
        <Route path="/q/:id/result" element={<PublicQuizResult />} />

        {/* Legacy/Other routes? keeping minimal */}
      </Routes>
    </div>
  );
}

export default App;
