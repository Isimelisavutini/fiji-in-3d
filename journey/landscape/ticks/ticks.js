/*
  Per-frame hooks for things on a site that move (people, vehicles, animals).
  A site pushes fn(t, still, camera); landscape.js calls every hook once a frame, with t = seconds of
  animation (0 and still = true when animation is off or reduced motion is set, so things rest in pose).
  A hook should return early when the camera is far away.
*/
export const ticks = [];
