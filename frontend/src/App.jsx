import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import ClientLayout from './layouts/ClientLayout';
import LawyerLayout from './layouts/LawyerLayout';
import SecretaryLayout from './layouts/SecretaryLayout';
import AdminLayout from './layouts/AdminLayout';
import PublicLayout from './components/public/PublicLayout';
import LandingPage from './pages/public/LandingPage';
import LoginPage from './pages/public/LoginPage';
import SignupChoicePage from './pages/public/SignupChoicePage';
import ClientSignupPage from './pages/public/ClientSignupPage';
import FirmSignupPage from './pages/public/FirmSignupPage';
import VerifiedPage from './pages/public/VerifiedPage';
import PortalLayout from './layouts/PortalLayout';
import PlatformLayout from './layouts/PlatformLayout';
import PortalDashboardPage from './pages/portal/PortalDashboardPage';
import PortalDirectoryPage from './pages/portal/PortalDirectoryPage';
import PortalRequestsPage from './pages/portal/PortalRequestsPage';
import PlatformDashboardPage from './pages/platform/PlatformDashboardPage';
import PlatformApplicationsPage from './pages/platform/PlatformApplicationsPage';
import PlatformFirmsPage from './pages/platform/PlatformFirmsPage';
import ServiceRequestsPage from './pages/firm/ServiceRequestsPage';
import { useLanguage } from './context/LanguageContext';
import PageNotFound from './pages/PageNotFound';
import SettingsPage from './pages/SettingsPage';
import { ThemeProvider } from './context/ThemeContext';
import ClientDashboardPage from './pages/client/ClientDashboardPage';
import ClientProfilePage from './pages/client/ClientProfilePage';
import ClientCasesPage from './pages/client/ClientCasesPage';
import LawyerDashboardPage from './pages/lawyer/LawyerDashboardPage';
import LawyerClientsPage from './pages/lawyer/LawyerClientsPage';
import LawyerCasesPage from './pages/lawyer/LawyerCasesPage';
import LawyerConsultationsPage from './pages/lawyer/LawyerConsultationsPage';
import ClientAppointmentsPage from './pages/client/ClientAppointmentsPage';
import ClientDocumentsPage from './pages/client/ClientDocumentsPage';
import ClientJudicialPage from './pages/client/ClientJudicialPage';
import ClientPaymentsPage from './pages/client/ClientPaymentsPage';
import ClientConsultationsPage from './pages/client/ClientConsultationsPage';
import OfficeConsultationsPage from './pages/secretary/OfficeConsultationsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import SecretaryDashboardPage from './pages/secretary/SecretaryDashboardPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import NotificationsPage from './pages/NotificationsPage';
import LawyerAppointmentsPage from './pages/lawyer/LawyerAppointmentsPage';
import LawyerDeadlinesPage from './pages/lawyer/LawyerDeadlinesPage';
import LawyerInvoicesPage from './pages/lawyer/LawyerInvoicesPage';
import LawyerJudicialPage from './pages/lawyer/LawyerJudicialPage';
import LawyerDocumentsPage from './pages/lawyer/LawyerDocumentsPage';
import OfficeLawyersPage from './pages/secretary/OfficeLawyersPage';
import OfficeCasesPage from './pages/secretary/OfficeCasesPage';
import OfficePaymentsPage from './pages/secretary/OfficePaymentsPage';

function AppRoutes() {
  // Les textes sont traduits au rendu : changer de langue remonte l'arbre des pages pour tout retraduire.
  const { language } = useLanguage();
  return (
    <Routes key={language}>
      {/* ---- pages publiques ---- */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupChoicePage />} />
        <Route path="/signup/client" element={<ClientSignupPage />} />
        <Route path="/signup/firm" element={<FirmSignupPage />} />
        <Route path="/verified" element={<VerifiedPage />} />
      </Route>

      {/* ---- client inscrit, sans cabinet ---- */}
      <Route element={<ProtectedRoute allowedRoles={['platform_client']} />}>
        <Route path="/portal" element={<PortalLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<PortalDashboardPage />} />
          <Route path="directory" element={<PortalDirectoryPage />} />
          <Route path="requests" element={<PortalRequestsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>

      {/* ---- administrateur de la plateforme ---- */}
      <Route element={<ProtectedRoute allowedRoles={['platform_admin']} />}>
        <Route path="/platform" element={<PlatformLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<PlatformDashboardPage />} />
          <Route path="applications" element={<PlatformApplicationsPage />} />
          <Route path="firms" element={<PlatformFirmsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>

      {/* ---- espaces des cabinets ---- */}
      <Route element={<ProtectedRoute allowedRoles={['client']} />}>
                    <Route path="/client" element={<ClientLayout />}>
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="dashboard" element={<ClientDashboardPage />} />
                      <Route path="profile" element={<ClientProfilePage />} />
                      <Route path="cases" element={<ClientCasesPage />} />
                      <Route path="consultations" element={<ClientConsultationsPage />} />
                      <Route path="documents" element={<ClientDocumentsPage />} />
                      <Route path="judicial" element={<ClientJudicialPage />} />
                      <Route path="payments" element={<ClientPaymentsPage />} />
                      <Route path="appointments" element={<ClientAppointmentsPage />} />
                      <Route path="notifications" element={<NotificationsPage />} />
                      <Route path="settings" element={<SettingsPage />} />
                    </Route>
                  </Route>

                  <Route element={<ProtectedRoute allowedRoles={['lawyer', 'admin']} />}>
                    <Route path="/lawyer" element={<LawyerLayout />}>
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="dashboard" element={<LawyerDashboardPage />} />
                      <Route path="clients" element={<LawyerClientsPage />} />
            <Route path="requests" element={<ServiceRequestsPage eyebrow="Espace avocat" />} />
                      <Route path="cases" element={<LawyerCasesPage />} />
                      <Route path="judicial" element={<LawyerJudicialPage />} />
                      <Route path="deadlines" element={<LawyerDeadlinesPage />} />
                      <Route path="invoices" element={<LawyerInvoicesPage />} />
                      <Route path="appointments" element={<LawyerAppointmentsPage />} />
                      <Route path="documents" element={<LawyerDocumentsPage />} />
                      <Route path="consultations" element={<LawyerConsultationsPage />} />
                      <Route path="notifications" element={<NotificationsPage />} />
                      <Route path="settings" element={<SettingsPage />} />
                    </Route>
                  </Route>

                  <Route element={<ProtectedRoute allowedRoles={['secretary', 'admin']} />}>
                    <Route path="/secretary" element={<SecretaryLayout />}>
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="dashboard" element={<SecretaryDashboardPage />} />
                      <Route path="lawyers" element={<OfficeLawyersPage />} />
                      <Route path="clients" element={<LawyerClientsPage />} />
            <Route path="requests" element={<ServiceRequestsPage eyebrow="Espace secrétariat" />} />
                      <Route path="cases" element={<OfficeCasesPage />} />
                      <Route path="consultations" element={<OfficeConsultationsPage />} />
                      <Route path="appointments" element={<LawyerAppointmentsPage />} />
                      <Route path="documents" element={<LawyerDocumentsPage />} />
                      <Route path="payments" element={<OfficePaymentsPage />} />
                      <Route path="notifications" element={<NotificationsPage />} />
                      <Route path="settings" element={<SettingsPage />} />
                    </Route>
                  </Route>

                  <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                    <Route path="/admin" element={<AdminLayout />}>
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="dashboard" element={<AdminDashboardPage />} />
                      <Route path="users" element={<AdminUsersPage />} />
                      <Route path="lawyers" element={<AdminUsersPage initialRole="LAWYER" />} />
                      <Route path="secretaries" element={<AdminUsersPage initialRole="SECRETARY" />} />
                      <Route path="clients" element={<LawyerClientsPage />} />
            <Route path="requests" element={<ServiceRequestsPage eyebrow="Administration" />} />
                      <Route path="cases" element={<OfficeCasesPage />} />
                      <Route path="consultations" element={<OfficeConsultationsPage />} />
                      <Route path="billing" element={<LawyerInvoicesPage />} />
                      <Route path="settings" element={<SettingsPage />} />
                    </Route>
                  </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
