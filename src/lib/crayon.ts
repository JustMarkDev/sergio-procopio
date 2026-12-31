const IDLE_MS = 3500;
const FADE_MS = 2200;
const SWEEP_MS = 1500;
const FADE_STEP_MS = 50;

type Point = { x: number; y: number };

export function initCrayon(stage: HTMLElement) {
  if (stage.dataset.bound) return;
  stage.dataset.bound = "true";

  const canvas = stage.querySelector<HTMLCanvasElement>("[data-crayon-canvas]");
  const context = canvas?.getContext("2d");
  const mask = document.createElement("canvas");
  const brush = mask.getContext("2d");
  const source = canvas?.dataset.src;
  if (!canvas || !context || !brush || !source) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let drawing: HTMLImageElement | undefined;
  let width = 0;
  let height = 0;
  let frame = 0;
  let visible = false;
  let last: Point | undefined;
  let lastPaint = 0;
  let lastFade = 0;
  let sweepStart = 0;
  let swept = false;

  const clear = () => {
    brush.clearRect(0, 0, width, height);
    context.clearRect(0, 0, canvas.width, canvas.height);
  };

  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(1.25, window.devicePixelRatio || 1);
    canvas.width = mask.width = Math.round(width * scale);
    canvas.height = mask.height = Math.round(height * scale);
    brush.setTransform(scale, 0, 0, scale, 0, 0);
    brush.lineCap = "round";
  };

  const dab = ({ x, y }: Point) => {
    const radius = Math.max(30, width * 0.05);
    brush.globalCompositeOperation = "source-over";
    for (let i = 0; i < 16; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.sqrt(Math.random()) * radius;
      const length = 6 + Math.random() * 16;
      const cx = x + Math.cos(angle) * distance;
      const cy = y + Math.sin(angle) * distance;
      brush.lineWidth = 2 + Math.random() * 5;
      brush.beginPath();
      brush.moveTo(cx - length, cy + length * 0.85);
      brush.lineTo(cx + length, cy - length * 0.85);
      brush.stroke();
    }
  };

  const strokeTo = (point: Point) => {
    const from = last ?? point;
    const steps = Math.min(
      40,
      Math.max(1, Math.ceil(Math.hypot(point.x - from.x, point.y - from.y) / 16)),
    );
    for (let i = 1; i <= steps; i += 1) {
      dab({
        x: from.x + ((point.x - from.x) * i) / steps,
        y: from.y + ((point.y - from.y) * i) / steps,
      });
    }
    last = point;
  };

  const sweep = (now: number) => {
    const progress = Math.min(1, (now - sweepStart) / SWEEP_MS);
    strokeTo({
      x: width * (0.2 + 0.55 * progress),
      y: height * (0.48 + 0.4 * Math.sin(progress * 42)),
    });
    lastPaint = now;
    if (progress === 1) {
      sweepStart = 0;
      last = undefined;
    }
  };

  const render = (now: number) => {
    frame = 0;
    if (!visible || !drawing || !canvas.isConnected) return;
    if (sweepStart) sweep(now);

    const idle = now - lastPaint;
    if (idle > IDLE_MS + FADE_MS) {
      clear();
      return;
    }
    if (idle > IDLE_MS && now - lastFade > FADE_STEP_MS) {
      lastFade = now;
      brush.globalCompositeOperation = "destination-out";
      brush.save();
      brush.globalAlpha = 0.1;
      brush.fillRect(0, 0, width, height);
      brush.restore();
    }

    context.globalCompositeOperation = "copy";
    context.drawImage(mask, 0, 0);
    context.globalCompositeOperation = "source-in";
    context.drawImage(drawing, 0, 0, canvas.width, canvas.height);
    context.globalCompositeOperation = "source-over";
    frame = requestAnimationFrame(render);
  };

  const wake = () => {
    if (!frame && visible && drawing) frame = requestAnimationFrame(render);
  };

  const start = () => {
    if (!visible || !drawing) return;
    if (!swept) {
      swept = true;
      sweepStart = performance.now();
      lastPaint = sweepStart;
    }
    wake();
  };

  const load = async () => {
    const image = new Image();
    image.src = source;
    try {
      await image.decode();
    } catch {
      return;
    }
    drawing = image;
    start();
  };

  stage.addEventListener("pointermove", (event) => {
    if (!drawing) return;
    const bounds = canvas.getBoundingClientRect();
    if (sweepStart) {
      sweepStart = 0;
      last = undefined;
    }
    strokeTo({ x: event.clientX - bounds.left, y: event.clientY - bounds.top });
    lastPaint = performance.now();
    wake();
  });
  for (const type of ["pointerleave", "pointercancel"]) {
    stage.addEventListener(type, () => {
      if (!sweepStart) last = undefined;
    });
  }

  new ResizeObserver(() => {
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) resize();
  }).observe(canvas);

  const preload = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      preload.disconnect();
      void load();
    },
    { rootMargin: "600px" },
  );
  preload.observe(stage);

  new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      start();
    },
    { threshold: 0.3 },
  ).observe(stage);
}
