import { notFound } from "next/navigation";
import { MotionShowcaseClient } from "@/components/MotionShowcaseClient";

export default function MotionShowcasePage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return <MotionShowcaseClient />;
}
