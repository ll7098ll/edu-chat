import { useEffect } from "react";
import { useAuthStore } from "@/stores/authStore";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";

/**
 * Provider 패턴 — 인증 초기화 책임 분리
 *
 * App.tsx의 AppContent 컴포넌트가 라우팅 + 인증 초기화를 동시에
 * 담당하던 문제를 해결합니다.
 *
 * - 인증 초기화(initAuth / onAuthStateChanged 구독)를 독립 컴포넌트로 캡슐화
 * - 초기화 완료 전 전체 앱 렌더링 차단 (로딩 스피너 표시)
 * - unsubscribe 정리(cleanup)를 이 컴포넌트가 단독으로 책임
 */
interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const initAuth = useAuthStore((s) => s.initAuth);
  const isInitialized = useAuthStore((s) => s.isInitialized);

  useEffect(() => {
    const unsubscribe = initAuth();
    return unsubscribe; // Firebase onAuthStateChanged 구독 해제
  }, [initAuth]);

  if (!isInitialized) {
    return <LoadingSpinner message="EduChat 로딩 중..." />;
  }

  return <>{children}</>;
}
