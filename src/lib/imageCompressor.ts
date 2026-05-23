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
