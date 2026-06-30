import { encode } from 'blurhash';

export const getClampedSize = (
  width: number,
  height: number,
  max: number,
): { width: number; height: number } => {
  if (width >= height && width > max) {
    return { width: max, height: Math.round((height / width) * max) };
  }

  if (height > width && height > max) {
    return { width: Math.round((width / height) * max), height: max };
  }

  return { width, height };
};

export const loadImage = async (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (...args) => reject(args);
    img.src = src;
  });

export const getImageData = (image: HTMLImageElement, resolutionX: number, resolutionY: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = resolutionX;
  canvas.height = resolutionY;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Failed to get 2D context from canvas');
  }
  context.drawImage(image, 0, 0, resolutionX, resolutionY);
  return context.getImageData(0, 0, resolutionX, resolutionY);
};

export const generateBlurhash = async (file: File): Promise<string> => {
  const imageUrl = URL.createObjectURL(file);
  
  try {
    const img = await loadImage(imageUrl);
    const clampedSize = getClampedSize(img.width, img.height, 64);
    const imageData = getImageData(img, clampedSize.width, clampedSize.height);
    
    const blurhash = encode(
      imageData.data,
      imageData.width,
      imageData.height,
      4, // componentX
      4, // componentY
    );
    
    return blurhash;
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
};
