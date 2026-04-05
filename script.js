const HEART_COLOR = '#fd798f';
const FRAME_COUNT = 24;

const canvas = document.getElementById('heart-canvas');
const ctx = canvas.getContext('2d', { alpha: true });

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

function heartFunction(t, scale, centerX, centerY) {
  const x = 16 * Math.sin(t) ** 3;
  const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
  return {
    x: centerX + x * scale,
    y: centerY + y * scale,
  };
}

function scatterInside(x, y, centerX, centerY, beta = 0.15) {
  const ratioX = -beta * Math.log(Math.max(Math.random(), 1e-6));
  const ratioY = -beta * Math.log(Math.max(Math.random(), 1e-6));
  const dx = ratioX * (x - centerX);
  const dy = ratioY * (y - centerY);
  return { x: x - dx, y: y - dy };
}

function shrink(x, y, centerX, centerY, ratio) {
  const distance = ((x - centerX) ** 2 + (y - centerY) ** 2) ** 0.6 || 1;
  const force = -1 / distance;
  const dx = ratio * force * (x - centerX);
  const dy = ratio * force * (y - centerY);
  return { x: x - dx, y: y - dy };
}

function curve(p) {
  return (2 * Math.sin(4 * p)) / Math.PI;
}

class HeartParticleSystem {
  constructor() {
    this.points = [];
    this.edgeDiffusionPoints = [];
    this.centerDiffusionPoints = [];
    this.frames = [];
    this.frameCount = FRAME_COUNT;
    this.lastTime = 0;
    this.elapsed = 0;
    this.currentFrame = 0;
    this.frameDuration = 1000 / 30;
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.resize();
    this.rebuild();
    requestAnimationFrame(this.animate.bind(this));
  }

  resize() {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);

    canvas.width = Math.floor(viewportWidth * dpr);
    canvas.height = Math.floor(viewportHeight * dpr);
    canvas.style.width = `${viewportWidth}px`;
    canvas.style.height = `${viewportHeight}px`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.width = viewportWidth;
    this.height = viewportHeight;
    this.centerX = this.width / 2;
    this.centerY = this.height / 2;

    const minSide = Math.min(this.width, this.height);
    this.baseScale = Math.max(6.8, minSide / 42);
    this.heartSize = minSide;

    const viewportFactor = Math.min((this.width * this.height) / 420000, 1.55);
    this.baseDensity = Math.floor(1200 * viewportFactor + 700);
    this.haloSpread = Math.max(10, minSide * 0.028);
    this.shadowBlur = Math.max(16, minSide * 0.036);
  }

  rebuild() {
    const density = this.baseDensity;
    this.points = [];
    this.edgeDiffusionPoints = [];
    this.centerDiffusionPoints = [];
    this.frames = [];

    for (let i = 0; i < density; i += 1) {
      const t = randomRange(0, Math.PI * 2);
      this.points.push(heartFunction(t, this.baseScale, this.centerX, this.centerY));
    }

    for (const point of this.points) {
      for (let i = 0; i < 3; i += 1) {
        this.edgeDiffusionPoints.push(
          scatterInside(point.x, point.y, this.centerX, this.centerY, 0.3)
        );
      }
    }

    for (let i = 0; i < density * 2; i += 1) {
      const point = this.points[(Math.random() * this.points.length) | 0];
      this.centerDiffusionPoints.push(
        scatterInside(point.x, point.y, this.centerX, this.centerY, 0.18)
      );
    }

    for (let frame = 0; frame < this.frameCount; frame += 1) {
      this.frames[frame] = this.buildFrame(frame);
    }
  }

  calcPosition(x, y, ratio) {
    const force = 1 / ((((x - this.centerX) ** 2 + (y - this.centerY) ** 2) ** 0.52) || 1);
    const drift = this.reduceMotion ? 0.45 : 1;
    const dx = ratio * force * (x - this.centerX) + randomRange(-2, 2) * drift;
    const dy = ratio * force * (y - this.centerY) + randomRange(-2, 2) * drift;
    return { x: x - dx, y: y - dy };
  }

  buildFrame(frameIndex) {
    const phase = (frameIndex / this.frameCount) * Math.PI * 2;
    const pulse = this.reduceMotion ? 0.35 : 1;
    const ratio = 15 * curve(phase) * pulse;
    const haloRadius = (4 + 6 * (1 + curve(phase))) * pulse;
    const haloNumber = Math.floor((2200 + 2600 * Math.abs(curve(phase) ** 2)) * (0.7 + this.baseDensity / 2500));
    const framePoints = [];
    const haloSeen = new Set();

    for (let i = 0; i < haloNumber; i += 1) {
      const t = randomRange(0, Math.PI * 2);
      let { x, y } = heartFunction(t, this.baseScale * 1.05, this.centerX, this.centerY);
      ({ x, y } = shrink(x, y, this.centerX, this.centerY, haloRadius));
      x += randomRange(-this.haloSpread, this.haloSpread);
      y += randomRange(-this.haloSpread, this.haloSpread);
      const key = `${x.toFixed(0)},${y.toFixed(0)}`;
      if (!haloSeen.has(key)) {
        haloSeen.add(key);
        framePoints.push({ x, y, size: Math.random() < 0.45 ? 1 : 2, alpha: 0.22 });
      }
    }

    for (const point of this.points) {
      const moved = this.calcPosition(point.x, point.y, ratio);
      framePoints.push({ x: moved.x, y: moved.y, size: 2, alpha: 0.96 });
    }

    for (const point of this.edgeDiffusionPoints) {
      const moved = this.calcPosition(point.x, point.y, ratio);
      framePoints.push({ x: moved.x, y: moved.y, size: Math.random() < 0.5 ? 1 : 2, alpha: 0.75 });
    }

    for (const point of this.centerDiffusionPoints) {
      const moved = this.calcPosition(point.x, point.y, ratio * 0.2);
      framePoints.push({ x: moved.x, y: moved.y, size: Math.random() < 0.55 ? 1 : 2, alpha: 0.62 });
    }

    return framePoints;
  }

  render(frameIndex) {
    ctx.clearRect(0, 0, this.width, this.height);

    const glowRadius = Math.min(this.width, this.height) * 0.42;
    const gradient = ctx.createRadialGradient(
      this.centerX,
      this.centerY,
      16,
      this.centerX,
      this.centerY,
      glowRadius
    );
    gradient.addColorStop(0, 'rgba(255,255,255,0.035)');
    gradient.addColorStop(0.45, 'rgba(253,121,143,0.03)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    const points = this.frames[frameIndex % this.frameCount] || [];
    ctx.save();
    ctx.shadowBlur = this.shadowBlur;
    ctx.shadowColor = HEART_COLOR;

    for (const point of points) {
      ctx.globalAlpha = point.alpha;
      ctx.fillStyle = HEART_COLOR;
      ctx.fillRect(point.x, point.y, point.size, point.size);
    }

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  animate(timestamp) {
    if (!this.lastTime) {
      this.lastTime = timestamp;
    }

    const delta = timestamp - this.lastTime;
    this.lastTime = timestamp;
    this.elapsed += delta;

    if (this.elapsed >= this.frameDuration) {
      this.currentFrame = (this.currentFrame + 1) % this.frameCount;
      this.elapsed = 0;
    }

    this.render(this.currentFrame);
    requestAnimationFrame(this.animate.bind(this));
  }
}

const heart = new HeartParticleSystem();

let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    heart.resize();
    heart.rebuild();
  }, 120);
});
