import { BrowserRouter, Routes, Route } from "react-router-dom";
import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/providers/AuthProvider";
import { Navbar } from "@/components/shared/Navbar";
import { PageTransition } from "@/components/shared/PageTransition";
import { RoleGuard } from "@/components/shared/RoleGuard";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";

// Lazy-loaded pages (코드 스플리팅)
const Landing = lazy(() => import("@/pages/Landing").then(m => ({ default: m.Landing })));
const TeacherLogin = lazy(() => import("@/pages/TeacherLogin").then(m => ({ default: m.TeacherLogin })));
const TeacherDashboard = lazy(() => import("@/pages/TeacherDashboard").then(m => ({ default: m.TeacherDashboard })));
const CreateRoom = lazy(() => import("@/pages/CreateRoom").then(m => ({ default: m.CreateRoom })));
const MonitorRoom = lazy(() => import("@/pages/MonitorRoom").then(m => ({ default: m.MonitorRoom })));
const StudentJoin = lazy(() => import("@/pages/StudentJoin").then(m => ({ default: m.StudentJoin })));
const StudentChat = lazy(() => import("@/pages/StudentChat").then(m => ({ default: m.StudentChat })));

/** 라우팅만 담당 — 인증 상태는 AuthProvider가 보장 */
function AppRoutes() {
  return (
    <>
      <Navbar />
      <Suspense fallback={<LoadingSpinner message="페이지 로딩 중..." />}>
        <PageTransition>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<TeacherLogin />} />
          <Route path="/join" element={<StudentJoin />} />
          <Route path="/join/:code" element={<StudentJoin />} />
          <Route
            path="/dashboard"
            element={
              <RoleGuard allowedRoles={["teacher"]} redirectTo="/login">
                <TeacherDashboard />
              </RoleGuard>
            }
          />
          <Route
            path="/create-room"
            element={
              <RoleGuard allowedRoles={["teacher"]} redirectTo="/login">
                <CreateRoom />
              </RoleGuard>
            }
          />
          <Route
            path="/monitor/:roomId"
            element={
              <RoleGuard allowedRoles={["teacher"]} redirectTo="/login">
                <MonitorRoom />
              </RoleGuard>
            }
          />
          <Route
            path="/chat/:roomId"
            element={
              <RoleGuard allowedRoles={["student"]} redirectTo="/join">
                <StudentChat />
              </RoleGuard>
            }
          />
        </Routes>
        </PageTransition>
      </Suspense>
      <Toaster position="bottom-right" richColors />
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      {/* Provider 패턴: 인증 초기화 완료 후 자식 렌더링 보장 */}
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
