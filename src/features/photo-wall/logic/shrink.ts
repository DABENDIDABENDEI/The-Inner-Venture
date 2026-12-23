/** 照片縮到長邊 1024 再存，免得幾張就把空間用完。 */
export async function shrink(file: File, edge = 1024): Promise<string> {
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/webp', 0.85)
  } finally { bitmap.close() }
}
