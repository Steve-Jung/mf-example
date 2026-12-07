const MAX_WIDTH = 1500;
const QUALITY = 0.9;

/**
 * 업로드 전 이미지를 webp로 변환한다. 변환에 실패하면 원본 File을 그대로 돌려줘야
 * 업로드 자체가 막히지 않는다.
 */
export async function imageToWebp(file: File): Promise<File> {
  try {
    return await convert(file);
  } catch {
    return file;
  }
}

function convert(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let { width, height } = img;
      if (width > MAX_WIDTH) {
        height = Math.round((height * MAX_WIDTH) / width);
        width = MAX_WIDTH;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('canvas context 획득 실패'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('webp 변환 실패'));
            return;
          }
          const name = file.name.replace(/\.\w+$/, '') || 'profile';
          resolve(new File([blob], `${name}.webp`, { type: 'image/webp' }));
        },
        'image/webp',
        QUALITY,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('이미지 로드 실패'));
    };

    img.src = objectUrl;
  });
}
