"use client";

import { setMotion, useStill } from "@/lib/motion";

/** Lets anyone stop the moving parts, whatever their device settings. */
export function MotionToggle() {
  const still = useStill();
  return <button type="button" className="hover:text-white motion-reduce:hidden" onClick={() => setMotion(still)}>{still ? "Play animations" : "Pause animations"}</button>;
}
