import { Navigate, Route, Routes } from 'react-router-dom';
import AcademyHomePage from './academy/pages/AcademyHomePage.jsx';
import AcademyLessonPage from './academy/pages/AcademyLessonPage.jsx';
import AcademyPracticePage from './academy/pages/AcademyPracticePage.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { useAuth } from './context/AuthContext.jsx';
import GamePage from './pages/GamePage.jsx';
import HomePage from './pages/HomePage.jsx';
import LobbyPage from './pages/LobbyPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/lobby" replace /> : <HomePage />} />
      <Route path="/login" element={user ? <Navigate to="/lobby" replace /> : <LoginPage />} />
      <Route
        path="/register"
        element={user ? <Navigate to="/lobby" replace /> : <RegisterPage />}
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Navigate to="/lobby" replace />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/academy"
        element={
          <ProtectedRoute>
            <AcademyHomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/academy/lesson/:id"
        element={
          <ProtectedRoute>
            <AcademyLessonPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/academy/practice"
        element={
          <ProtectedRoute>
            <AcademyPracticePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/lobby"
        element={
          <ProtectedRoute>
            <LobbyPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/game/:tableId"
        element={
          <ProtectedRoute>
            <GamePage />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}