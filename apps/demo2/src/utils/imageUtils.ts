import { onFilesUpLoad } from '@/utils/apis/files';

export const convertImageUrl = (url: string | null | undefined, convertSize: 100 | 300 | 500 | 1000) => {
  if (!url || typeof url !== 'string') return;
  const urlIndex = url.lastIndexOf('@--');
  const findConvertString = url.substring(urlIndex + 1, urlIndex + 3);
  if (urlIndex === -1) return url;
  switch (convertSize) {
    case 100: return url.replace(findConvertString, '100');
    case 300: return url.replace(findConvertString, '300');
    case 500: return url.replace(findConvertString, '500');
    case 1000: return url.replace(findConvertString, '1000');
    default: return url;
  }
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const base64ToFile = (base64: string, filename: string): File => {
  const arr = base64.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) u8arr[n] = bstr.charCodeAt(n);
  return new File([u8arr], filename, { type: mime });
};

export async function fileToWebp(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const maxWidth = 1500;
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject('canvas error');
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return reject('blob error');
          resolve(new File([blob], file.name.replace(/\.\w+$/, '.webp'), { type: 'image/webp' }));
        },
        'image/webp',
        0.9,
      );
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

export const convertImagesToWebpFiles = async (images: any[]): Promise<{ webpFiles: File[]; urls: string[] }> => {
  const files = (images || [])
    .filter((img) => typeof img === 'string' && img.startsWith('data:image'))
    .map((img: string, index: number) => base64ToFile(img, `product-image-${index}.png`));
  const urls = (images || []).filter((img) => typeof img === 'string' && !img.startsWith('data:image'));
  const webpFiles = await Promise.all(
    files.map(async (file) => {
      try { return await fileToWebp(file); }
      catch { return file; }
    }),
  );
  return { webpFiles, urls };
};

export const uploadImages = async (webpFiles: File[]): Promise<string[]> => {
  const uploadPromises = webpFiles.map((file, index) => {
    const formData = new FormData();
    formData.append('files', file, `product-image-file-name-${index}`);
    return onFilesUpLoad(formData);
  });
  const filesUploadResArr = webpFiles.length > 0 ? await Promise.all(uploadPromises) : [];
  const filesUploadRes = filesUploadResArr.flat();
  return filesUploadRes?.filter((item: { url?: string }) => !!item.url).map((item: { url: string }) => item.url) || [];
};
