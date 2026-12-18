import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import DashboardLayout from '@/layouts/DashboardLayout';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ToastNotification from '@/components/ToastNotification';
import LandingPage from '@/pages/LandingPage';
import FeaturesPage from '@/pages/FeaturesPage';
import PricingPage from '@/pages/PricingPage';
import DocsPage from '@/pages/DocsPage';
import ContactPage from '@/pages/ContactPage';
import ConfigStatusPage from '@/pages/ConfigStatusPage';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage';
import DashboardPage from '@/pages/DashboardPage';
import ProjectsPage from '@/pages/ProjectsPage';
import ProjectDetailPage from '@/pages/ProjectDetailPage';
import UploadPage from '@/pages/UploadPage';
import FileManagerPage from '@/pages/FileManagerPage';
import DeploymentsPage from '@/pages/DeploymentsPage';
import ConsolePage from '@/pages/ConsolePage';
import AnalyticsPage from '@/pages/AnalyticsPage';
import SettingsPage from '@/pages/SettingsPage';
import BannedPage from '@/pages/BannedPage';
import AdminOverviewPage from '@/pages/admin/AdminOverviewPage';
import AdminUsersPage from '@/pages/admin/AdminUsersPage';
import AdminProjectsPage from '@/pages/admin/AdminProjectsPage';
import AdminStoragePage from '@/pages/admin/AdminStoragePage';
import AdminBansPage from '@/pages/admin/AdminBansPage';
import AdminAnalyticsPage from '@/pages/admin/AdminAnalyticsPage';
import AdminLogsPage from '@/pages/admin/AdminLogsPage';
import AdminSettingsPage from '@/pages/admin/AdminSettingsPage';

function PublicLayout({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  return (
    <div className="min-h-screen">
      <Navbar authenticated={Boolean(session)} />
      {children}
      <Footer />
      <ToastNotification />
    </div>
  );
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  return <PublicLayout>{children}</PublicLayout>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<PublicRoute><LandingPage /></PublicRoute>} />
          <Route path="/features" element={<PublicRoute><FeaturesPage /></PublicRoute>} />
          <Route path="/pricing" element={<PublicRoute><PricingPage /></PublicRoute>} />
          <Route path="/docs" element={<PublicRoute><DocsPage /></PublicRoute>} />
          <Route path="/contact" element={<PublicRoute><ContactPage /></PublicRoute>} />
          <Route path="/config-status" element={<PublicRoute><ConfigStatusPage /></PublicRoute>} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:id" element={<ProjectDetailPage />} />
            <Route path="/projects/:id/files" element={<FileManagerPage />} />
            <Route path="/projects/:id/console" element={<ConsolePage />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/deployments" element={<DeploymentsPage />} />
            <Route path="/console" element={<ConsolePage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/admin" element={<AdminOverviewPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/projects" element={<AdminProjectsPage />} />
            <Route path="/admin/storage" element={<AdminStoragePage />} />
            <Route path="/admin/bans" element={<AdminBansPage />} />
            <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
            <Route path="/admin/logs" element={<AdminLogsPage />} />
            <Route path="/admin/settings" element={<AdminSettingsPage />} />
          </Route>

          <Route path="/banned" element={<BannedPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
