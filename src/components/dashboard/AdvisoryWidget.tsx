import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sparkles,
  ArrowRight,
  Wifi,
} from "lucide-react";
import type { Student, Message } from "@/types";
import { checkIsOnline } from "@/lib/presence";

interface AdvisoryWidgetProps {
  students: Student[];
  allMessages: Message[];
  presenceNow: Date;
  onSelectStudent: (studentId: string) => void;
}

interface AdvisoryItem {
  id: string;
  studentId: string;
  nickname: string;
  type: "sos" | "sentiment_frustrated" | "sentiment_confused" | "inactive" | "flagged";
  severity: "high" | "medium" | "low";
  reason: string;
  timeLabel?: string;
}

export function AdvisoryWidget({
  students,
  allMessages,
  presenceNow,
  onSelectStudent,
}: AdvisoryWidgetProps) {
  const advisoryList = useMemo(() => {
    const list: AdvisoryItem[] = [];

    students.forEach((student) => {
      const isOnline = checkIsOnline(student, presenceNow);

      // 1. SOS 도움 요청 (최상위 우선순위)
      if (student.needsHelp) {
        list.push({
          id: `sos-${student.id}`,
          studentId: student.id,
          nickname: student.nickname,
          type: "sos",
          severity: "high",
          reason: "🙋‍♂️ 교사에게 명시적으로 SOS 도움을 요청했습니다. 즉시 개입이 권장됩니다.",
        });
        return; // 최상위 경고가 있으므로 개별 알림 추가 스킵
      }

      // 2. 금칙어 감지
      if (student.flagged) {
        list.push({
          id: `flagged-${student.id}`,
          studentId: student.id,
          nickname: student.nickname,
          type: "flagged",
          severity: "high",
          reason: "🚨 대화 내용 중 설정된 부적절 언어(금칙어)가 감지되었습니다. 지도가 필요합니다.",
        });
        return;
      }

      // 3. 감정 붕괴 (좌절)
      if (student.sentiment === "frustrated") {
        list.push({
          id: `frustrated-${student.id}`,
          studentId: student.id,
          nickname: student.nickname,
          type: "sentiment_frustrated",
          severity: "high",
          reason: "😰 AI와의 학습 대화에서 여러 차례 한계를 느끼며 깊은 좌절감을 표출하고 있습니다.",
        });
        return;
      }

      // 4. 개념 혼란
      if (student.sentiment === "confused") {
        list.push({
          id: `confused-${student.id}`,
          studentId: student.id,
          nickname: student.nickname,
          type: "sentiment_confused",
          severity: "medium",
          reason: "😕 핵심 개념에 대해 방향성을 잡지 못하고 혼동하는 모습이 포착되었습니다.",
        });
        return;
      }

      // 5. 온라인 상태이나 장기 질문 없음 (Inactivity > 120초)
      if (isOnline) {
        const studentMsgs = allMessages.filter(
          (m) => m.studentId === student.id && m.role === "student"
        );
        let lastActiveTime = student.joinedAt?.toDate
          ? student.joinedAt.toDate().getTime()
          : presenceNow.getTime();

        if (studentMsgs.length > 0) {
          const lastMsg = studentMsgs[studentMsgs.length - 1];
          if (lastMsg.timestamp?.toDate) {
            lastActiveTime = lastMsg.timestamp.toDate().getTime();
          }
        }

        const diffSeconds = (presenceNow.getTime() - lastActiveTime) / 1000;
        if (diffSeconds > 120) {
          const minutes = Math.floor(diffSeconds / 60);
          list.push({
            id: `inactive-${student.id}`,
            studentId: student.id,
            nickname: student.nickname,
            type: "inactive",
            severity: "low",
            reason: `⏳ 입장 후 약 ${minutes}분간 AI 튜터에게 어떠한 질문이나 답변도 보내지 않고 정체되어 있습니다.`,
          });
        }
      }
    });

    // Severity 우선순위 정렬 (high -> medium -> low)
    const severityWeight = { high: 3, medium: 2, low: 1 };
    return list.sort((a, b) => severityWeight[b.severity] - severityWeight[a.severity]);
  }, [students, allMessages, presenceNow]);

  return (
    <Card className="border-border/50 bg-card flex flex-col h-full shadow-sm relative overflow-hidden">
      {/* Decorative top pulse block */}
      {advisoryList.some((item) => item.severity === "high") && (
        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-red-500 via-orange-500 to-red-500 animate-pulse z-10" />
      )}
      
      <CardHeader className="pb-3 shrink-0 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-bold flex items-center gap-2">
          <Sparkles className="h-4.5 w-4.5 text-primary" />
          실시간 AI 개입 추천 (Advisory)
        </CardTitle>
        <Badge variant="secondary" className="text-[10px] font-semibold gap-1">
          <Wifi className="h-3 w-3 text-success animate-pulse" />
          실시간 진단 중
        </Badge>
      </CardHeader>
      
      <CardContent className="flex-1 min-h-0 p-0">
        <ScrollArea className="h-full">
          <div className="p-4 pt-0 space-y-2.5">
            {advisoryList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground">
                <div className="h-10 w-10 rounded-full bg-success/10 flex items-center justify-center text-success mb-2.5">
                  <Wifi className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold">참가 중인 모든 학생들의 상태가 원활합니다.</p>
                <p className="text-[10px] text-muted-foreground/70 mt-0.5">교사의 긴급 개입이 필요한 대상이 없습니다.</p>
              </div>
            ) : (
              advisoryList.map((item) => (
                <div
                  key={item.id}
                  className={`flex flex-col rounded-xl p-3 border.5 transition-all text-xs relative overflow-hidden shadow-[0_2px_8px_-3px_rgba(0,0,0,0.05)] ${
                    item.severity === "high"
                      ? "bg-destructive/5 border-destructive/20 hover:bg-destructive/10"
                      : item.severity === "medium"
                        ? "bg-warning/5 border-warning/20 hover:bg-warning/10"
                        : "bg-blue-500/5 border-blue-500/10 hover:bg-blue-500/10"
                  }`}
                >
                  {/* Left severity indicator stripe */}
                  <div
                    className={`absolute left-0 top-0 bottom-0 w-[4px] ${
                      item.severity === "high"
                        ? "bg-destructive"
                        : item.severity === "medium"
                          ? "bg-warning"
                          : "bg-blue-500"
                    }`}
                  />
                  
                  <div className="flex items-center justify-between pl-1">
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className="text-sm">{item.nickname}</span>
                      {item.severity === "high" ? (
                        <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20 text-[9px] h-4.5 px-1 font-extrabold uppercase">정밀지도</Badge>
                      ) : item.severity === "medium" ? (
                        <Badge variant="outline" className="bg-warning/15 text-warning border-warning/30 text-[9px] h-4.5 px-1 font-bold">도움권고</Badge>
                      ) : (
                        <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20 text-[9px] h-4.5 px-1 font-bold">질문정체</Badge>
                      )}
                    </div>
                    
                    <Button
                      onClick={() => onSelectStudent(item.studentId)}
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/5 transition-all"
                      title="1:1 채팅 보기"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  
                  <p className="mt-1.5 pl-1 text-[11px] leading-relaxed text-muted-foreground/90 font-medium">
                    {item.reason}
                  </p>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
