/**
 * Custom QR Code SVG component using qr.js directly.
 * Replaces react-qr-code which has React 19 CJS interop issues.
 */
import { useMemo } from "react";
// @ts-expect-error – qr.js ships no type declarations
import QRCodeLib from "qr.js/lib/QRCode";
// @ts-expect-error – qr.js ships no type declarations
import ErrorCorrectLevel from "qr.js/lib/ErrorCorrectLevel";

interface QRCodeSVGProps {
  value: string;
  size?: number;
  level?: "L" | "M" | "Q" | "H";
  bgColor?: string;
  fgColor?: string;
  className?: string;
  style?: React.CSSProperties;
}

export function QRCodeSVG({
  value,
  size = 256,
  level = "M",
  bgColor = "#FFFFFF",
  fgColor = "#000000",
  className,
  style,
}: QRCodeSVGProps) {
  const cells = useMemo(() => {
    const qr = new QRCodeLib(-1, ErrorCorrectLevel[level]);

    // Encode value as UTF-8 bytes then binary string (same as react-qr-code)
    const utf8Bytes = Array.from(new TextEncoder().encode(value));
    const binaryString = utf8Bytes
      .map((b: number) => String.fromCharCode(b & 0xff))
      .join("");

    qr.addData(binaryString, "Byte");
    qr.make();
    return qr.modules as boolean[][];
  }, [value, level]);

  const cellCount = cells.length;

  // Build SVG path data for foreground (filled) and background (empty) cells
  const fgPath = cells
    .map((row, y) =>
      row
        .map((cell, x) =>
          cell ? `M${x},${y}h1v1h-1z` : ""
        )
        .join("")
    )
    .join("");

  const bgPath = cells
    .map((row, y) =>
      row
        .map((cell, x) =>
          !cell ? `M${x},${y}h1v1h-1z` : ""
        )
        .join("")
    )
    .join("");

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${cellCount} ${cellCount}`}
      className={className}
      style={style}
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="crispEdges"
    >
      <path d={bgPath} fill={bgColor} />
      <path d={fgPath} fill={fgColor} />
    </svg>
  );
}
