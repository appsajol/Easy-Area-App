/**
 * Client-side image resizing and compression utility to ensure uploaded maps stay well under the Firestore 1MB document limit.
 */
export function resizeAndCompressImage(file: File, maxDimension: number = 3600, quality: number = 0.90): Promise<{ url: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        
        // Scale down if any dimension exceeds maximum allowed dimension
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          // Fallback if canvas ctx is unavailable
          resolve({ url: reader.result as string, width: img.width, height: img.height });
          return;
        }
        
        ctx.drawImage(img, 0, 0, width, height);
        
        let compressedUrl = canvas.toDataURL('image/jpeg', quality);
        let currentQuality = quality;
        let currentDim = maxDimension;

        // Loop to dynamically downscale or compress if base64 string approaches Firestore 1MB document storage limit (approx 980KB base64 string)
        while (compressedUrl.length > 980000 && currentQuality > 0.4) {
          if (currentQuality > 0.6) {
            currentQuality -= 0.1;
          } else {
            currentDim = Math.round(currentDim * 0.8);
            let w = img.width;
            let h = img.height;
            if (w > currentDim || h > currentDim) {
              if (w > h) {
                h = Math.round((h * currentDim) / w);
                w = currentDim;
              } else {
                w = Math.round((w * currentDim) / h);
                h = currentDim;
              }
            }
            canvas.width = w;
            canvas.height = h;
            ctx.drawImage(img, 0, 0, w, h);
            width = w;
            height = h;
          }
          compressedUrl = canvas.toDataURL('image/jpeg', currentQuality);
        }
        
        resolve({ url: compressedUrl, width, height });
      };
      img.onerror = (err) => reject(err);
      img.src = reader.result as string;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}
