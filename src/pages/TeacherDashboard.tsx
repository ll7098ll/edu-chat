import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { useRoomStore } from "@/stores/roomStore";
import { getCountFromServer, collection, doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Users,
  MessageSquare,
  Clock,
  Play,
  Pause,
  Square,
  MoreVertical,
  Eye,
  Share2,
  Target,
  BookOpen,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Room } from "@/types";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";

import { StatsOverview } from "@/components/dashboard/StatsOverview";
import { BentoGrid, BentoCard } from "@/components/dashboard/BentoGrid";
import { SkeletonLoader } from "@/components/shared/SkeletonLoader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ShareDialog } from "@/components/shared/ShareDialog";

function RoomStatusBadge({ status }: { status: Room["status"] }) {
  const config = {
    active: { label: "진행 중", className: "bg-success/15 text-success border-success/30" },
    paused: { label: "일시 정지", className: "bg-warning/15 text-warning border-warning/30" },
    ended: { label: "종료됨", className: "bg-muted text-muted-foreground border-border" },
  };
  const c = config[status];
  return <Badge variant="outline" className={c.className}>{c.label}</Badge>;
}


/* ─── Room Card (Bento-styled) ─────────────────────────────────── */
function RoomCard({ room }: { room: Room }) {
  const navigate = useNavigate();
  const { updateRoomStatus, deleteRoom } = useRoomStore();
  const [shareOpen, setShareOpen] = useState(false);

  const createdAgo = room.createdAt?.toDate
    ? formatDistanceToNow(room.createdAt.toDate(), { addSuffix: true, locale: ko })
    : "";

  const isLive = room.status === "active";

  return (
    <>
      <BentoCard
        isActive={isLive}
        onClick={() => navigate(`/monitor/${room.id}`)}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-bold text-lg tracking-tight truncate">{room.title}</h3>
              <RoomStatusBadge status={room.status} />
            </div>
            <p className="text-sm font-medium text-muted-foreground/80">
              {room.subject} · {room.gradeLevel}
            </p>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex items-center justify-center h-8 w-8 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg hover:bg-accent cursor-pointer" onClick={(e) => e.stopPropagation()}>
                <MoreVertical className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate(`/monitor/${room.id}`); }}>
                <Eye className="mr-2 h-4 w-4" />
                모니터링
              </DropdownMenuItem>
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setShareOpen(true); }}>
                <Share2 className="mr-2 h-4 w-4" />
                공유하기
              </DropdownMenuItem>
              {room.status === "active" && (
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); updateRoomStatus(room.id, "paused"); }}>
                  <Pause className="mr-2 h-4 w-4" />
                  일시 정지
                </DropdownMenuItem>
              )}
              {room.status === "paused" && (
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); updateRoomStatus(room.id, "active"); }}>
                  <Play className="mr-2 h-4 w-4" />
                  재개하기
                </DropdownMenuItem>
              )}
              {room.status === "ended" && (
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); updateRoomStatus(room.id, "active"); }}>
                  <Play className="mr-2 h-4 w-4" />
                  재시작하기
                </DropdownMenuItem>
              )}
              {room.status !== "ended" && (
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); updateRoomStatus(room.id, "ended"); }}>
                  <Square className="mr-2 h-4 w-4" />
                  종료하기
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={(e) => { e.stopPropagation(); deleteRoom(room.id); }}
              >
                삭제하기
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Stats row */}
        <div className="mt-4 flex items-center gap-4 text-[13px] font-semibold text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            <span>{room.stats?.totalStudents ?? 0}명</span>
            {isLive && (room.stats?.totalStudents ?? 0) > 0 && (
              <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5" />
            <span>{room.stats?.totalMessages ?? 0}개</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            <span>{createdAgo}</span>
          </div>
        </div>

        {/* Learning goals + Room code */}
        <div className="mt-3 flex items-center gap-2">
          <div className="inline-flex items-center rounded-lg bg-muted/40 px-2.5 py-1.5 font-mono text-xs tracking-widest border border-border/30">
            {room.roomCode}
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground flex-1">
            <Target className="h-3 w-3" />
            목표 {room.learningGoals?.length ?? 0}개
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs opacity-0 group-hover:opacity-100 transition-opacity rounded-lg"
            onClick={(e) => { e.stopPropagation(); setShareOpen(true); }}
          >
            <Share2 className="h-3.5 w-3.5 mr-1" />
            공유
          </Button>
        </div>
      </BentoCard>

      <ShareDialog room={room} open={shareOpen} onOpenChange={setShareOpen} />
    </>
  );
}

export function TeacherDashboard() {
  const { user } = useAuthStore();
  const { rooms, isLoading, loadTeacherRooms } = useRoomStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      const unsub = loadTeacherRooms(user.uid);
      return () => unsub();
    }
  }, [user, loadTeacherRooms]);

  // Migrate old rooms that are missing stats (runs once per room)
  const migratedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    rooms.forEach(async (room) => {
      if (migratedRef.current.has(room.id)) return;
      if (!room.stats || room.stats.totalStudents === undefined || room.stats.totalStudents === 0) {
        migratedRef.current.add(room.id);
        try {
          const studentSnap = await getCountFromServer(collection(db, "rooms", room.id, "students"));
          const messageSnap = await getCountFromServer(collection(db, "rooms", room.id, "messages"));
          
          const sCount = studentSnap.data().count;
          const mCount = messageSnap.data().count;

          if ((sCount > 0 && room.stats?.totalStudents !== sCount) || 
              (mCount > 0 && room.stats?.totalMessages !== mCount)) {
            await updateDoc(doc(db, "rooms", room.id), {
              "stats.totalStudents": sCount,
              "stats.totalMessages": mCount,
              "stats.activeStudents": room.status === "active" ? sCount : 0,
            });
          }
        } catch (e) {
          console.error("Migration failed for room:", room.id, e);
          migratedRef.current.delete(room.id); // 실패 시 재시도 허용
        }
      }
    });
  }, [rooms]);

  const activeRooms = rooms.filter((r) => r.status === "active");
  const pausedRooms = rooms.filter((r) => r.status === "paused");
  const endedRooms = rooms.filter((r) => r.status === "ended");

  // Aggregate stats
  const totalStudents = rooms.reduce((s, r) => s + (r.stats?.totalStudents ?? 0), 0);
  const totalMessages = rooms.reduce((s, r) => s + (r.stats?.totalMessages ?? 0), 0);
  const totalGoals = rooms.reduce((s, r) => s + (r.learningGoals?.length ?? 0), 0);

  return (
    <div className="min-h-screen pt-20 pb-10 px-4">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* ─── Header ─── */}
        <div className="flex items-end justify-between">
          <div className="animate-fade-slide-up">
            <h1 className="text-4xl font-extrabold tracking-tight">
              안녕하세요, <span className="gradient-text">{user?.displayName}</span> 선생님
            </h1>
            <p className="mt-2 text-lg font-medium text-muted-foreground/90">
              오늘도 학생들의 성장을 함께 이끌어보세요 ✨
            </p>
          </div>
          <Link to="/create-room">
            <Button className="gradient-bg border-0 text-white gap-2 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all hover:scale-[1.02] active:scale-[0.98]">
              <Plus className="h-4 w-4" />
              새 수업 만들기
            </Button>
          </Link>
        </div>

        {/* ─── Stats Overview ─── */}
        {!isLoading && rooms.length > 0 && (
          <StatsOverview
            stats={[
              { label: "진행 중인 수업", value: activeRooms.length, suffix: "개", icon: <BookOpen className="h-5 w-5" />, color: "bg-success/15 text-success" },
              { label: "총 참여 학생", value: totalStudents, suffix: "명", icon: <Users className="h-5 w-5" /> },
              { label: "총 대화 수", value: totalMessages, suffix: "개", icon: <MessageSquare className="h-5 w-5" />, color: "bg-info/15 text-info" },
              { label: "학습 목표", value: totalGoals, suffix: "개", icon: <Target className="h-5 w-5" />, color: "bg-warning/15 text-warning" },
            ]}
          />
        )}

        {/* ─── Room Grid ─── */}
        {isLoading ? (
          <SkeletonLoader variant="dashboard" />
        ) : rooms.length === 0 ? (
          <EmptyState
            variant="rooms"
            action={{ label: "새 수업 만들기", onClick: () => navigate("/create-room") }}
          />
        ) : (
          <div className="space-y-8">
            {activeRooms.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
                  진행 중
                  <Badge variant="secondary" className="text-xs ml-1">{activeRooms.length}</Badge>
                </h2>
                <BentoGrid>
                  {activeRooms.map((room) => (
                    <RoomCard key={room.id} room={room} />
                  ))}
                </BentoGrid>
              </section>
            )}

            {pausedRooms.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-warning" />
                  일시 정지
                  <Badge variant="secondary" className="text-xs ml-1">{pausedRooms.length}</Badge>
                </h2>
                <BentoGrid>
                  {pausedRooms.map((room) => (
                    <RoomCard key={room.id} room={room} />
                  ))}
                </BentoGrid>
              </section>
            )}

            {endedRooms.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold mb-4 text-muted-foreground">
                  종료된 수업
                  <Badge variant="outline" className="text-xs ml-2">{endedRooms.length}</Badge>
                </h2>
                <BentoGrid>
                  {endedRooms.map((room) => (
                    <RoomCard key={room.id} room={room} />
                  ))}
                </BentoGrid>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
