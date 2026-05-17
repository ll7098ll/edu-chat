import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Share2, QrCode, Copy, Check, Link as LinkIcon } from "lucide-react";
import { QRCodeSVG } from "@/components/shared/QRCodeSVG";
import type { Room } from "@/types";
import { buildJoinUrl } from "@/stores/roomStore";

export function ShareDialog({
  room,
  open,
  onOpenChange,
}: {
  room: Room;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [copied, setCopied] = useState<"link" | "code" | null>(null);
  const joinUrl = buildJoinUrl(room.roomCode);

  const copyToClipboard = async (text: string, type: "link" | "code") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(type);
      setTimeout(() => setCopied(null), 2000);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5 text-primary" />
            수업 공유하기
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Room info */}
          <div className="rounded-xl bg-muted/30 border border-border/40 p-3">
            <p className="font-medium text-sm">{room.title}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {room.subject} · {room.gradeLevel}
            </p>
          </div>

          {/* QR Code */}
          <div className="flex flex-col items-center gap-3">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <QrCode className="h-4 w-4" />
              QR코드로 입장
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <QRCodeSVG
                value={joinUrl}
                size={200}
                level="M"
                fgColor="#1e1b4b"
              />
            </div>
            <p className="text-xs text-muted-foreground text-center">
              학생들이 스마트폰 카메라로 스캔하면 바로 입장할 수 있습니다
            </p>
          </div>

          {/* Room Code */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <span>🔑</span>
              입장 코드
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center justify-center rounded-xl bg-muted/40 border border-border/50 py-3 font-mono text-2xl tracking-[0.3em] font-bold text-foreground">
                {room.roomCode}
              </div>
              <Button
                variant="outline"
                size="icon"
                className="shrink-0 h-12 w-12 rounded-xl"
                onClick={() => copyToClipboard(room.roomCode, "code")}
              >
                {copied === "code" ? (
                  <Check className="h-4 w-4 text-success" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Link copy */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <LinkIcon className="h-4 w-4" />
              입장 링크
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-xs text-muted-foreground truncate font-mono">
                {joinUrl}
              </div>
              <Button
                variant="outline"
                size="icon"
                className="shrink-0 rounded-xl"
                onClick={() => copyToClipboard(joinUrl, "link")}
              >
                {copied === "link" ? (
                  <Check className="h-4 w-4 text-success" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
