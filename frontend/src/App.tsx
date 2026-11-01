import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './lib/auth';

// Public pages
import { ContactPage } from './pages/public/ContactPage';
import { SuccessPage } from './pages/public/SuccessPage';
import { TicketTrackingPage } from './pages/public/TicketTrackingPage';
import { PrivacyPage } from './pages/public/PrivacyPage';
import { TermsPage } from './pages/public/TermsPage';
import { KnowledgeBasePublic } from './pages/public/KnowledgeBasePublic';

// Admin layout & pages
import { AdminLayout } from './components/layout/AdminLayout';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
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
import { KnowledgeBaseAdminPage } from './pages/admin/KnowledgeBaseAdminPage';
import { TeamPage } from './pages/admin/TeamPage';
import { AnalyticsPage } from './pages/admin/AnalyticsPage';
import { ActivityLogsPage } from './pages/admin/ActivityLogsPage';
import { ApiIntegrationPage } from './pages/admin/ApiIntegrationPage';
import { SettingsPage } from './pages/admin/SettingsPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<ContactPage />} />
          <Route path="/success" element={<SuccessPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/ticket/:reference" element={<TicketTrackingPage />} />
          <Route path="/ticket/lookup" element={<TicketTrackingPage />} />
          <Route path="/knowledge" element={<KnowledgeBasePublic />} />

          {/* Admin Login Route */}
          <Route path="/admin" element={<AdminLoginPage />} />

          {/* Admin Authenticated Dashboard Routes */}
          <Route path="/admin" element={<AdminLayout />}>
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
            <Route path="knowledge-base" element={<KnowledgeBaseAdminPage />} />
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
    </AuthProvider>
  );
}

export default App;
