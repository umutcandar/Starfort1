export function battleMetrics(w, h) {
  const isMobile = w <= 760;
  const landscape = w > h;
  const topSafe = landscape ? (h < 480 ? 82 : 115) : 120;
  const botSafe = landscape ? (h < 480 ? 76 : 105) : 155;
  const fieldH = Math.max(80, h - topSafe - botSafe);
  const groundY = topSafe + fieldH * .82;
  const backY = topSafe + fieldH * .66;
  return { w, h, isMobile, topSafe, botSafe, fieldH, groundY, backY };
}
export function fighterHeight(w, h, fieldH) {
  return Math.max(45, Math.min(310, h * .35, w * .22, fieldH * .63));
}
