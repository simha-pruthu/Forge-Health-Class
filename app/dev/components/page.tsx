import { notFound } from "next/navigation"
import { DemoGallery } from "@/components/forged"

export default function ComponentsGalleryPage() {
  if (process.env.NODE_ENV !== "development") notFound()
  return <DemoGallery />
}