interface BoardImageResult {
  image: string
  thumb: string
}

function toDataUrl(canvas: HTMLCanvasElement, preferredType: string, quality: number): string {
  for (const type of [preferredType, 'image/jpeg']) {
    try {
      const url = canvas.toDataURL(type, quality)
      if (url.startsWith(`data:${type}`)) return url
    } catch {
      // try next format
    }
  }
  return canvas.toDataURL('image/png')
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = (err) => reject(err)
    image.src = src
  })
}

async function svgToCanvas(
  svg: SVGSVGElement,
  width: number,
  height: number,
): Promise<HTMLCanvasElement> {
  const cloned = svg.cloneNode(true) as SVGSVGElement
  cloned.setAttribute('width', String(width))
  cloned.setAttribute('height', String(height))
  cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  const serialized = new XMLSerializer().serializeToString(cloned)
  const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`
  const image = await loadImage(svgUrl)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas context unavailable')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(image, 0, 0, width, height)
  return canvas
}

/** Export the tactic board as a compressed, low-resolution WebP/JPEG image and thumbnail. */
export async function exportBoardImage(svg: SVGSVGElement): Promise<BoardImageResult> {
  const mainCanvas = await svgToCanvas(svg, 960, 640)
  const thumbCanvas = await svgToCanvas(svg, 320, 213)
  return {
    image: toDataUrl(mainCanvas, 'image/webp', 0.6),
    thumb: toDataUrl(thumbCanvas, 'image/webp', 0.55),
  }
}
