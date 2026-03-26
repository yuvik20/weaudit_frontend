import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LayoutPage from './pages/Layout';
import LoginPage from './pages/LoginPage';
import AcceptInvitePage from './pages/AcceptInvitePage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import CombinedDashboardPage from './pages/CombinedDashboardPage';
import CallQualityDashboard from './pages/CallQualitydashboard';
import CallDetailsPage from './pages/CallDetailsPage';
import UserManagementPage from './pages/UserManagementPage';
import UploadPage from './pages/UploadPage';
import AgentPerformanceReport from './pages/AgentPerformanceReport';
import TotalCallsReport from './pages/TotalCallsReport';
import CallComplianceReport from './pages/CallComplianceReport';
import AnomalyAlertReport from './pages/AnomalyAlertReport';
import ApiAccessPage from './pages/ApiAccessPage';
import ProfileSettingsPage from './pages/ProfileSettingsPage';
import ClassificationsPage from './pages/ClassificationsPage';
import KeywordRulesPage from './pages/KeywordRulesPage';
import AuditLogPage from './pages/AuditLogPage';
import PlatformLoginPage from './pages/PlatformLoginPage';
import PlatformDashboardPage from './pages/PlatformDashboardPage';
import PlatformTenantWorkspacePage from './pages/PlatformTenantWorkspacePage';
import ChatDashboardPage from './pages/ChatDashboardPage';
import ChatDetailsPage from './pages/ChatDetailsPage';
import ChatUploadPage from './pages/ChatUploadPage';
import ChatAnalyticsPage from './pages/ChatAnalyticsPage';
import EmailDashboardPage from './pages/EmailDashboardPage';
import EmailDetailsPage from './pages/EmailDetailsPage';
import EmailUploadPage from './pages/EmailUploadPage';
import EmailAnalyticsPage from './pages/EmailAnalyticsPage';
import ScopeRoute from './components/ScopeRoute';
import RoleRoute from './components/RoleRoute';



const App: React.FC = () => {
  return (
    <Routes>

      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/platform/login" element={<PlatformLoginPage />} />
      <Route path="/signup" element={<Navigate to="/login" replace />} />
      <Route path="/accept-invite" element={<AcceptInvitePage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      <Route
        element={(
          <ScopeRoute scope="tenant">
            <LayoutPage />
          </ScopeRoute>
        )}
      >
        <Route path="/dashboard" element={<CombinedDashboardPage />} />
        <Route path="/call/dashboard" element={<CallQualityDashboard />} />
        <Route path="/calls" element={<CallDetailsPage />} />
        <Route
          path="/upload"
          element={(
            <RoleRoute allowedRoles={['tenant_admin', 'admin', 'user', 'owner']}>
              <UploadPage />
            </RoleRoute>
          )}
        />
        <Route path="/analytics" element={<Navigate to="/dashboard" replace />} />
        <Route path="/chat/dashboard" element={<ChatDashboardPage />} />
        <Route path="/chat/details" element={<ChatDetailsPage />} />
        <Route
          path="/chat/upload"
          element={(
            <RoleRoute allowedRoles={['tenant_admin', 'admin', 'user', 'owner']}>
              <ChatUploadPage />
            </RoleRoute>
          )}
        />
        <Route path="/chat/analytics" element={<ChatAnalyticsPage />} />
        <Route path="/chat/reports/total" element={<TotalCallsReport analysisType="chat" />} />
        <Route path="/chat/reports/compliance" element={<CallComplianceReport analysisType="chat" />} />
        <Route path="/chat/reports/agent-performance" element={<AgentPerformanceReport analysisType="chat" />} />
        <Route path="/chat/reports/anomalies" element={<AnomalyAlertReport analysisType="chat" />} />
        <Route path="/email" element={<Navigate to="/email/dashboard" replace />} />
        <Route path="/email/analysis" element={<Navigate to="/email/dashboard" replace />} />
        <Route path="/email/dashboard" element={<EmailDashboardPage />} />
        <Route path="/email/details" element={<EmailDetailsPage />} />
        <Route
          path="/email/upload"
          element={(
            <RoleRoute allowedRoles={['tenant_admin', 'admin', 'user', 'owner']}>
              <EmailUploadPage />
            </RoleRoute>
          )}
        />
        <Route path="/email/analytics" element={<EmailAnalyticsPage />} />
        <Route path="/email/reports/total" element={<TotalCallsReport analysisType="email" />} />
        <Route path="/email/reports/compliance" element={<CallComplianceReport analysisType="email" />} />
        <Route path="/email/reports/agent-performance" element={<AgentPerformanceReport analysisType="email" />} />
        <Route path="/email/reports/anomalies" element={<AnomalyAlertReport analysisType="email" />} />
        <Route
          path="/users"
          element={(
            <RoleRoute allowedRoles={['tenant_admin', 'admin', 'owner']}>
              <UserManagementPage />
            </RoleRoute>
          )}
        />
        <Route
          path="/api-access"
          element={(
            <RoleRoute allowedRoles={['tenant_admin', 'admin', 'owner']}>
              <ApiAccessPage />
            </RoleRoute>
          )}
        />
        <Route
          path="/classifications"
          element={(
            <RoleRoute allowedRoles={['tenant_admin', 'admin', 'owner']}>
              <ClassificationsPage />
            </RoleRoute>
          )}
        />
        <Route
          path="/classifications/keywords"
          element={(
            <RoleRoute allowedRoles={['tenant_admin', 'admin', 'owner']}>
              <KeywordRulesPage />
            </RoleRoute>
          )}
        />
        <Route
          path="/audit-log"
          element={(
            <RoleRoute allowedRoles={['tenant_admin', 'admin', 'auditor', 'owner']}>
              <AuditLogPage />
            </RoleRoute>
          )}
        />
        <Route path="/profile-settings" element={<ProfileSettingsPage />} />
        <Route path="/reports/agent-performance" element={<AgentPerformanceReport />} />
        <Route path="/reports/total-calls" element={<TotalCallsReport />} />
        <Route path="/reports/compliance" element={<CallComplianceReport />} />
        <Route path="/reports/anomalies" element={<AnomalyAlertReport />} />
      </Route>

      <Route
        path="/platform"
        element={(
          <ScopeRoute scope="platform">
            <PlatformDashboardPage />
          </ScopeRoute>
        )}
      />
      <Route
        path="/platform/tenants/:tenantId"
        element={(
          <ScopeRoute scope="platform">
            <PlatformTenantWorkspacePage />
          </ScopeRoute>
        )}
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};


export default App;
