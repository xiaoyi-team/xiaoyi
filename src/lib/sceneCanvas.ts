export const desktopCanvas = { width: 1920, height: 1080 };
export const touchCanvas = { width: 667, height: 375 };
const candyDesktopCanvas = { ...desktopCanvas, height: 1081 };

export function fitScene(
  width: number,
  height: number,
  canvas: { width: number; height: number },
) {
  return Math.min(width / canvas.width, height / canvas.height);
}

export function getCandyCanvas(width: number, height: number) {
  const desktop = width >= 1024;
  const canvas = desktop ? candyDesktopCanvas : touchCanvas;
  return {
    ...canvas,
    entranceHeight: desktop ? desktopCanvas.height : touchCanvas.height,
    scale: Math.min(fitScene(width, height, canvas), desktop ? 1 : Infinity),
  };
}

export function getVoteCanvas(width: number, height: number) {
  const mobile = width < 1024;
  const canvas = mobile ? touchCanvas : desktopCanvas;
  return { ...canvas, mobile, scale: fitScene(width, height, canvas) };
}
