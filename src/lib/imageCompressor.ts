export interface FirestoreImagePayload {
  dataUrl: string;
  base64: string;
  mimeType: "image/jpeg";
}

/**
 * Firestore 문서(1MB 제한)에 안전하게 저장할 수 있도록 이미지를 JPEG Data URL로 압축합니다.
 * Canvas 재인코딩으로 SVG 등 위험한 포맷을 제거하고, 최대 길이(기본 400,000자) 이하로 자동 조절합니다.
 */
export function compressImageForFirestore(
  file: File,
  maxDataUrlChars = 400_000
): Promise<FirestoreImagePayload> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("이미지 파일만 첨부할 수 있습니다."));
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const attempts: Array<{ maxWidth: number; quality: number }> = [
          { maxWidth: 960, quality: 0.75 },
          { maxWidth: 800, quality: 0.65 },
          { maxWidth: 640, quality: 0.55 },
          { maxWidth: 480, quality: 0.45 },
        ];

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("이미지 처리 컨텍스트를 생성할 수 없습니다."));
          return;
        }

        let lastDataUrl = "";
        for (const { maxWidth, quality } of attempts) {
          let width = img.width;
          let height = img.height;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }

          canvas.width = width;
          canvas.height = height;
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          lastDataUrl = dataUrl;
          if (dataUrl.length <= maxDataUrlChars) {
            const base64 = dataUrl.split(",")[1] ?? "";
            resolve({ dataUrl, base64, mimeType: "image/jpeg" });
            return;
          }
        }

        if (lastDataUrl && lastDataUrl.length <= 440_000) {
          const base64 = lastDataUrl.split(",")[1] ?? "";
          resolve({ dataUrl: lastDataUrl, base64, mimeType: "image/jpeg" });
          return;
        }

        reject(new Error("이미지 용량이 너무 큽니다. 더 작은 이미지를 선택해 주세요."));
      };
      img.onerror = () => reject(new Error("이미지를 불러올 수 없습니다."));
    };
    reader.onerror = () => reject(new Error("이미지 파일을 읽을 수 없습니다."));
  });
}

/**
 * 클라이언트 측 이미지 압축 유틸리티
 * 
 * 모바일 카메라 촬영본 등 원본 대용량 이미지를 업로드 전에
 * 지정된 해상도(기본 너비 1200px)와 JPEG 압축률(기본 75%)로 줄입니다.
 */
export function compressImage(
  file: File,
  maxWidth = 1200,
  quality = 0.75
): Promise<File> {
  return new Promise((resolve) => {
    // 이미지가 아니면 압축 과정 없이 바로 원본 반환
    if (!file.type.startsWith("image/")) {
      return resolve(file);
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        // 지정된 최대 너비를 넘는 경우 비율대로 리사이징
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          return resolve(file); // context를 획득할 수 없는 경우 원본 반환
        }

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: "image/jpeg",
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              resolve(file); // blob 생성 실패 시 원본 반환
            }
          },
          "image/jpeg",
          quality
        );
      };
      img.onerror = () => {
        resolve(file); // 이미지 로드 실패 시 원본 반환
      };
    };
    reader.onerror = () => {
      resolve(file); // 파일 읽기 실패 시 원본 반환
    };
  });
}
