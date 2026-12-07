import { notFound } from "next/navigation"
import { VizGallery } from "@/components/viz/gallery"

export default function ComponentsGalleryPage() {
  if (process.env.NODE_ENV !== "development") notFound()
  return <VizGallery />
}
