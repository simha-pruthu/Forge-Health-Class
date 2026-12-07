/** Downscales an image blob to max ~800px on the long edge, JPEG ~0.7 quality (bug #2). */
export function downscaleBlob(blob: Blob): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    const url = URL.createObjectURL(blob)
    image.onload = () => {
      const scale = Math.min(1, 800 / Math.max(image.width, image.height))
      const canvas = document.createElement("canvas")
      canvas.width = Math.round(image.width * scale) || 1
      canvas.height = Math.round(image.height * scale) || 1
      const ctx = canvas.getContext("2d")
      ctx?.drawImage(image, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error("The photo could not be read."))),
        "image/jpeg",
        0.7
      )
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("The photo could not be read."))
    }
    image.src = url
  })
}

export function downscalePhoto(file: File): Promise<Blob> {
  if (!/^(image\/jpeg|image\/png|image\/webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) {
    return Promise.reject(new Error("Choose a JPEG, PNG, or WebP photo up to 10 MB."))
  }
  return downscaleBlob(file)
}
