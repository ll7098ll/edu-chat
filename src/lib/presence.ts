import type { Student } from "@/types";

/**
 * 학생의 온라인 여부를 lastActiveAt과 isOnline 필드를 기반으로 동적으로 판단합니다.
 * @param student 학생 객체
 * @param now 기준이 되는 현재 시각 (동적 리렌더링 대응)
 * @returns 온라인 여부 (boolean)
 */
export function checkIsOnline(student: Student, now = new Date()): boolean {
  if (!student.isOnline) return false;
  if (!student.lastActiveAt) return false;

  const lastActiveDate = student.lastActiveAt.toDate
    ? student.lastActiveAt.toDate()
    : new Date(student.lastActiveAt as unknown as string | number | Date);

  const diffSeconds = (now.getTime() - lastActiveDate.getTime()) / 1000;
  
  // 하트비트 주기 15초의 2배(30초) + 네트워크/서버 지연 마진(5초) = 35초
  return diffSeconds < 35;
}
