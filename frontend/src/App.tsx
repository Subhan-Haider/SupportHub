import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './lib/auth';
import { ToastProvider } from './components/ui/Toast';

// Public pages
import { ContactPage } from './pages/public/ContactPage';
import { SuccessPage } from './pages/public/SuccessPage';
import { TicketTrackingPage } from './pages/public/TicketTrackingPage';
import { PrivacyPage } from './pages/public/PrivacyPage';
import { TermsPage } from './pages/public/TermsPage';

// Admin layout & pages
import { AdminLayout } from './components/layout/AdminLayout';
import { DashboardOverviewPage } from './pages/admin/DashboardOverviewPage';
import { TicketsPage } from './pages/admin/TicketsPage';
import { TicketDetailPage } from './pages/admin/TicketDetailPage';
import { InboxPage } from './pages/admin/InboxPage';
import { CustomersPage } from './pages/admin/CustomersPage';
import { CustomerDetailPage } from './pages/admin/CustomerDetailPage';
import { ProjectsPage } from './pages/admin/ProjectsPage';
import { EmailTemplatesPage } from './pages/admin/EmailTemplatesPage';
import { EmailProvidersPage } from './pages/admin/EmailProvidersPage';
import { AutomationPage } from './pages/admin/AutomationPage';
import { AnalyticsPage } from './pages/admin/AnalyticsPage';
import { ActivityLogsPage } from './pages/admin/ActivityLogsPage';
import { ApiIntegrationPage } from './pages/admin/ApiIntegrationPage';
import { SettingsPage } from './pages/admin/SettingsPage';
import { TeamPage } from './pages/admin/TeamPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<ContactPage />} />
          <Route path="/success" element={<SuccessPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/ticket/:reference" element={<TicketTrackingPage />} />
          <Route path="/ticket/lookup" element={<TicketTrackingPage />} />

          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Admin routes require an authenticated LootOps administrator. */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardOverviewPage />} />
            <Route path="tickets" element={<TicketsPage />} />
            <Route path="tickets/:id" element={<TicketDetailPage />} />
            <Route path="inbox" element={<InboxPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="customers/:id" element={<CustomerDetailPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="email-templates" element={<EmailTemplatesPage />} />
            <Route path="email-providers" element={<EmailProvidersPage />} />
            <Route path="automation" element={<AutomationPage />} />
            <Route path="team" element={<TeamPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="activity" element={<ActivityLogsPage />} />
            <Route path="api" element={<ApiIntegrationPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Catch-all fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
