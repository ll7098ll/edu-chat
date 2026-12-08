import { useRef, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import cloud from "d3-cloud";

interface ResponsiveWordCloudProps {
  keywords: [string, number][];
  tick?: number;
}

interface CloudWord extends cloud.Word {
  text: string;
  value: number;
}

export default function ResponsiveWordCloud({ keywords, tick = 0 }: ResponsiveWordCloudProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [cloudWords, setCloudWords] = useState<CloudWord[]>([]);

  // 컨테이너 크기 측정 (ResizeObserver 사용)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) setDims({ w, h });
    };

    const t1 = setTimeout(measure, 50);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      clearTimeout(t1);
      ro.disconnect();
    };
  }, []);
  
  const width = dims?.w ?? 0;
  const height = dims?.h ?? 0;

  // 워드클라우드 레이아웃 계산
  useEffect(() => {
    if (width === 0 || height === 0 || keywords.length === 0) return;

    let seed = 42 + tick * 10;
    const random = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    const layout = cloud<CloudWord>()
      .size([width, height])
      .words(keywords.map(([text, value]) => ({ text, value })))
      .padding(8)
      .rotate(() => (random() > 0.8 ? (random() > 0.5 ? 90 : -90) : 0))
      .font("Pretendard, sans-serif")
      .fontWeight("800")
      .fontSize((d) => Math.min(16 + Math.pow(d.value, 0.7) * 15, 65))
      .random(random)
      .on("end", (computedWords: CloudWord[]) => {
        setCloudWords(computedWords);
      });
      
    layout.start();
  }, [width, height, keywords, tick]);

  if (width === 0 || height === 0) {
    return <div ref={containerRef} className="w-full h-full min-h-[300px]" />;
  }

  const twColors = ["#6366f1", "#ec4899", "#14b8a6", "#f59e0b", "#8b5cf6", "#ef4444", "#0ea5e9", "#10b981"];

  return (
    <div ref={containerRef} className="w-full h-full flex items-center justify-center font-sans dynamic-wordcloud overflow-hidden relative" style={{ minHeight: '300px' }}>
      <style>
        {`
          .dynamic-wordcloud span {
            cursor: pointer;
            position: absolute;
            white-space: nowrap;
            line-height: 1;
          }
          .dynamic-wordcloud span:hover {
            filter: drop-shadow(0px 4px 10px rgba(0,0,0,0.3)) brightness(1.2);
            -webkit-text-stroke: 0.5px currentColor;
            opacity: 1 !important;
            z-index: 10;
          }
        `}
      </style>
      <div style={{ position: 'relative', width, height }}>
        <AnimatePresence>
          {cloudWords.map((w, i) => (
            <motion.span
              key={w.text}
              initial={{
                opacity: 0,
                scale: 0.1,
                left: `${width / 2}px`,
                top: `${height / 2}px`,
                rotate: 0,
                x: "-50%",
                y: "-50%"
              }}
              animate={{
                opacity: 1,
                scale: 1,
                left: `${width / 2 + (w.x ?? 0)}px`,
                top: `${height / 2 + (w.y ?? 0)}px`,
                rotate: w.rotate ?? 0,
                fontSize: `${w.size ?? 16}px`,
                color: twColors[(i + tick) % twColors.length],
                x: "-50%",
                y: "-50%"
              }}
              exit={{
                opacity: 0,
                scale: 0.1,
                left: `${width / 2}px`,
                top: `${height / 2}px`,
                rotate: 0
              }}
              transition={{
                type: "spring",
                bounce: 0.2,
                duration: 1.5,
                opacity: { duration: 0.6 }
              }}
              style={{
                fontFamily: w.font,
                fontWeight: w.weight,
              }}
            >
              {w.text}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
