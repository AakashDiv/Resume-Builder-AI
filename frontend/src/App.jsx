import { Suspense, lazy } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { isAuthenticated } from "../services/authStorage.js";
import HomePage from "../pages/HomePage4.jsx";
import ProtectedRoute from "../layout/ProtectedRoute.jsx";
import PublicRoute from "../layout/PublicRoute.jsx";
import AppShell from "../layout/AppShell.jsx";
import MarketingLayout from "../layout/MarketingLayout.jsx";
import AdminLayout from "../layout/AdminLayout.jsx";
import AdminProtectedRoute from "../layout/AdminProtectedRoute.jsx";

// Each page is downloaded only when it is first opened.
const SignupPage = lazy(() => import("../pages/SignupPage.jsx"));
const LoginPage = lazy(() => import("../pages/LoginPage.jsx"));
const TemplatesPage = lazy(() => import("../pages/TemplatesPage.jsx"));
const PublicPricingPage = lazy(() => import("../pages/PublicPricingPage.jsx"));
const JobSearchPage = lazy(() => import("../pages/JobSearchPage.jsx"));
const DashboardPage = lazy(() => import("../pages/DashboardPage.jsx"));
const ResumeBuilderPage = lazy(() => import("../pages/ResumeBuilderPage.jsx"));
const ImproveResumePage = lazy(() => import("../pages/ImproveResumePage.jsx"));
const AtsScorePage = lazy(() => import("../pages/AtsScorePage.jsx"));
const TailorResumePage = lazy(() => import("../pages/TailorResumePage.jsx"));
const CoverLetterPage = lazy(() => import("../pages/CoverLetterPage.jsx"));
const SubscriptionPage = lazy(() => import("../pages/SubscriptionPage.jsx"));
const ProfilePage = lazy(() => import("../pages/ProfilePage.jsx"));
const ApplicationsPage = lazy(() => import("../pages/ApplicationsPage.jsx"));
const BlogListPage = lazy(() => import("../pages/BlogListPage.jsx"));
const BlogDetailPage = lazy(() => import("../pages/BlogDetailPage.jsx"));
const AdminBlogsPage = lazy(() => import("../pages/AdminBlogsPage.jsx"));
const AdminBlogEditorPage = lazy(() => import("../pages/AdminBlogEditorPage.jsx"));
const StaticInfoPage = lazy(() => import("../pages/StaticInfoPage.jsx"));
const AdminLoginPage = lazy(() => import("../pages/admin/AdminLoginPage.jsx"));
const AdminDashboardPage = lazy(() => import("../pages/admin/AdminDashboardPage.jsx"));
const ApplyReviewPage = lazy(() => import("../pages/ApplyReviewPage.jsx"));
const AdminBlogsListPage = lazy(() => import("../pages/admin/AdminBlogsListPage.jsx"));
const AdminBlogEditorPageNew = lazy(() => import("../pages/admin/AdminBlogEditorPage.jsx"));
const AdminMediaPage = lazy(() => import("../pages/admin/AdminMediaPage.jsx"));
const AdminCategoriesPage = lazy(() => import("../pages/admin/AdminCategoriesPage.jsx"));
const AdminSettingsPage = lazy(() => import("../pages/admin/AdminSettingsPage.jsx"));

const ForgotPasswordPage = lazy(() => import("../pages/PasswordPages.jsx").then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import("../pages/PasswordPages.jsx").then((m) => ({ default: m.ResetPasswordPage })));

const FeaturesPage = lazy(() => import("../pages/FeaturesPage.jsx"));

const appRoutes = [
  { path: "dashboard", element: <DashboardPage /> },
  { path: "job-search", element: <JobSearchPage /> },
  { path: "resume-builder", element: <ResumeBuilderPage /> },
  { path: "improve-resume", element: <ImproveResumePage /> },
  { path: "ats-score", element: <AtsScorePage /> },
  { path: "tailor-resume", element: <TailorResumePage /> },
  { path: "cover-letter", element: <CoverLetterPage /> },
  { path: "applications", element: <ApplicationsPage /> },
  { path: "apply", element: <ApplyReviewPage /> },
  { path: "subscription", element: <SubscriptionPage /> },
  { path: "profile", element: <ProfilePage /> },
  { path: "admin/blogs", element: <AdminBlogsPage /> },
  { path: "admin/blogs/create", element: <AdminBlogEditorPage /> },
  { path: "admin/blogs/edit/:id", element: <AdminBlogEditorPage /> }
];

/* Signed-in users get the builder inside the app, with the same menu as every other page. */
function PublicBuilder() {
  const { search, state } = useLocation();
  if (isAuthenticated()) return <Navigate to={{ pathname: "/app/resume-builder", search }} state={state} replace />;
  return <div className="mx-auto w-full max-w-[1600px] px-3 py-3"><ResumeBuilderPage /></div>;
}

export default function App() {
  return (
    <Suspense fallback={<p role="status" style={{ padding: 48, textAlign: "center" }}>Loading...</p>}>
    <Routes>
      <Route path="/" element={<MarketingLayout />}>
        <Route index element={<HomePage />} />
        <Route path="features" element={<FeaturesPage />} />
        <Route path="templates" element={<TemplatesPage />} />
        <Route path="pricing" element={<PublicPricingPage />} />
        <Route path="enterprise" element={<PublicPricingPage />} />
        <Route path="builder" element={<PublicBuilder />} />
        <Route path="blog" element={<BlogListPage />} />
        <Route path="blog/:slug" element={<BlogDetailPage />} />
        <Route path="privacy-policy" element={<StaticInfoPage type="privacy" />} />
        <Route path="terms" element={<StaticInfoPage type="terms" />} />
        <Route path="about" element={<StaticInfoPage type="about" />} />
        <Route path="contact" element={<StaticInfoPage type="contact" />} />
        <Route path="disclaimer" element={<StaticInfoPage type="disclaimer" />} />
      </Route>

      <Route
        path="/signup"
        element={
          <PublicRoute>
            <SignupPage />
          </PublicRoute>
        }
      />
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        {appRoutes.map((route) => (
          <Route key={route.path} path={route.path} element={route.element} />
        ))}
      </Route>
      <Route path="/dashboard" element={<Navigate to="/app/dashboard" replace />} />

      {/* Super Admin routes - completely separate from user auth */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route
        path="/admin"
        element={
          <AdminProtectedRoute>
            <AdminLayout />
          </AdminProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="blogs" element={<AdminBlogsListPage />} />
        <Route path="blogs/create" element={<AdminBlogEditorPageNew />} />
        <Route path="blogs/edit/:id" element={<AdminBlogEditorPageNew />} />
        <Route path="media" element={<AdminMediaPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
