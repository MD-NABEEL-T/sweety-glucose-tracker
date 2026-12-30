import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/layout/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import LoadingSpinner from './components/common/LoadingSpinner';
import ServerWakeupBanner from './components/common/ServerWakeupBanner';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import AddReadingPage from './pages/AddReadingPage';
import EditReadingPage from './pages/EditReadingPage';
import ReadingHistoryPage from './pages/ReadingHistoryPage';
import DailyReportPage from './pages/DailyReportPage';
import MonthToDateReportPage from './pages/MonthToDateReportPage';
import PreviousMonthReportPage from './pages/PreviousMonthReportPage';
import NotFoundPage from './pages/NotFoundPage';

const GuestRoute = ({ children }) => {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return <LoadingSpinner fullScreen label="Loading Sweety..." />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
};

const ProtectedPage = ({ children }) => (
  <ProtectedRoute>
    <AppLayout>{children}</AppLayout>
  </ProtectedRoute>
);

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <ServerWakeupBanner />
      <Routes>
        <Route
          path="/login"
          element={
            <GuestRoute>
              <LoginPage />
            </GuestRoute>
          }
        />
        <Route
          path="/register"
          element={
            <GuestRoute>
              <RegisterPage />
            </GuestRoute>
          }
        />

        <Route
          path="/"
          element={
            <ProtectedPage>
              <DashboardPage />
            </ProtectedPage>
          }
        />
        <Route
          path="/readings/new"
          element={
            <ProtectedPage>
              <AddReadingPage />
            </ProtectedPage>
          }
        />
        <Route
          path="/readings/:id/edit"
          element={
            <ProtectedPage>
              <EditReadingPage />
            </ProtectedPage>
          }
        />
        <Route
          path="/readings"
          element={
            <ProtectedPage>
              <ReadingHistoryPage />
            </ProtectedPage>
          }
        />
        <Route
          path="/reports/daily"
          element={
            <ProtectedPage>
              <DailyReportPage />
            </ProtectedPage>
          }
        />
        <Route
          path="/reports/month-to-date"
          element={
            <ProtectedPage>
              <MonthToDateReportPage />
            </ProtectedPage>
          }
        />
        <Route
          path="/reports/previous-month"
          element={
            <ProtectedPage>
              <PreviousMonthReportPage />
            </ProtectedPage>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  </BrowserRouter>
);

export default App;
