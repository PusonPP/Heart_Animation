const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const rand = (min, max) => min + Math.random() * (max - min);
const distance = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

const state = {
  width: 0,
  height: 0,
  dpr: 1,
  centerX: 0,
  centerY: 0,
  atomRadius: 0,
  coreRadius: 0,
  lastTime: performance.now(),
  orbits: [],
  coreNodes: [],
  sparkles: [],
  dust: []
};

class Orbit {
  constructor(options) {
    this.radiusRatio = options.radiusRatio;
    this.ellipseRatio = options.ellipseRatio;
    this.rotation = options.rotation;
    this.speed = options.speed;
    this.phase = options.phase;
    this.particleCount = options.particleCount;
    this.size = options.size;
    this.jitter = options.jitter;
    this.spread = options.spread;
    this.brightness = options.brightness;
  }

  pointAt(theta, time, wobble = 0) {
    const baseA = state.atomRadius * this.radiusRatio;
    const a = baseA * (1 + 0.012 * Math.sin(time * 0.0013 + this.phase));
    const b = a * this.ellipseRatio;

    const localX = a * Math.cos(theta);
    const localY = b * Math.sin(theta);

    const cosR = Math.cos(this.rotation + wobble);
    const sinR = Math.sin(this.rotation + wobble);

    return {
      x: state.centerX + localX * cosR - localY * sinR,
      y: state.centerY + localX * sinR + localY * cosR
    };
  }

  draw(time) {
    const phase = this.phase + time * this.speed;
    const step = (Math.PI * 2) / this.particleCount;

    for (let i = 0; i < this.particleCount; i += 1) {
      const progress = i / this.particleCount;
      const theta = phase + i * step;
      const wobble = 0.02 * Math.sin(time * 0.0014 + progress * Math.PI * 8 + this.phase);
      const point = this.pointAt(theta, time, wobble);

      const jitterAmount = this.jitter * (0.35 + 0.65 * Math.sin(progress * Math.PI * 6 + time * 0.001));
      const offsetX = rand(-jitterAmount, jitterAmount);
      const offsetY = rand(-jitterAmount, jitterAmount);
      const px = point.x + offsetX;
      const py = point.y + offsetY;
      const alpha = this.brightness * (0.28 + 0.72 * Math.pow(1 - progress, this.spread));
      const radius = this.size * (0.55 + 0.9 * Math.sin(progress * Math.PI * 10 + this.phase + time * 0.0012) ** 2);

      drawGlow(px, py, radius * 5.8, `rgba(255, 231, 169, ${alpha * 0.055})`);
      ctx.beginPath();
      ctx.fillStyle = `rgba(255, 246, 217, ${alpha})`;
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

class CoreNode {
  constructor(index) {
    this.index = index;
    this.angle = rand(0, Math.PI * 2);
    this.tilt = rand(-1, 1);
    this.radiusRatio = rand(0.18, 1);
    this.speed = rand(0.00045, 0.00135);
    this.phase = rand(0, Math.PI * 2);
    this.size = rand(1.2, 3.2);
    this.energy = rand(0.65, 1);
  }

  position(time) {
    const drift = time * this.speed + this.phase;
    const radius = state.coreRadius * this.radiusRatio * (0.76 + 0.24 * Math.sin(drift * 2.7 + this.index));
    const x = Math.cos(this.angle + drift) * radius;
    const y = Math.sin(this.angle * 1.2 - drift * 1.1) * radius * (0.72 + this.tilt * 0.18);

    return {
      x: state.centerX + x,
      y: state.centerY + y,
      size: this.size,
      energy: this.energy
    };
  }
}

class Sparkle {
  constructor() {
    this.reset(true);
  }

  reset(initial = false) {
    const band = rand(0.8, 1.25) * state.atomRadius;
    const angle = rand(0, Math.PI * 2);
    this.x = state.centerX + Math.cos(angle) * band;
    this.y = state.centerY + Math.sin(angle) * band * rand(0.55, 1.1);
    this.life = initial ? rand(0.1, 1) : 0;
    this.speed = rand(0.2, 0.65);
    this.radius = rand(0.8, 2.4);
    this.alpha = rand(0.14, 0.42);
  }

  update(dt) {
    this.life += dt * this.speed * 0.001;
    if (this.life >= 1) {
      this.reset();
    }
  }

  draw() {
    const pulse = Math.sin(this.life * Math.PI);
    const radius = this.radius * (0.55 + pulse * 1.4);
    const alpha = this.alpha * pulse;
    drawGlow(this.x, this.y, radius * 8, `rgba(255, 229, 175, ${alpha * 0.16})`);
    ctx.beginPath();
    ctx.fillStyle = `rgba(255, 245, 220, ${alpha})`;
    ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function buildScene() {
  state.orbits = [
    new Orbit({ radiusRatio: 1.03, ellipseRatio: 0.28, rotation: 0.08, speed: 0.00125, phase: 0.2, particleCount: 220, size: 1.1, jitter: 0.8, spread: 0.58, brightness: 0.72 }),
    new Orbit({ radiusRatio: 0.98, ellipseRatio: 0.36, rotation: 1.14, speed: -0.00105, phase: 1.4, particleCount: 240, size: 1.05, jitter: 0.9, spread: 0.7, brightness: 0.75 }),
    new Orbit({ radiusRatio: 0.94, ellipseRatio: 0.44, rotation: 2.2, speed: 0.00092, phase: 2.6, particleCount: 220, size: 1.0, jitter: 0.75, spread: 0.72, brightness: 0.66 }),
    new Orbit({ radiusRatio: 1.18, ellipseRatio: 0.52, rotation: -0.54, speed: 0.00072, phase: 3.1, particleCount: 280, size: 1.35, jitter: 1.2, spread: 0.65, brightness: 0.82 })
  ];

  const nodeCount = Math.round(clamp(state.atomRadius * 0.42, 70, 120));
  state.coreNodes = Array.from({ length: nodeCount }, (_, index) => new CoreNode(index));

  const sparkleCount = Math.round(clamp(state.atomRadius * 0.09, 18, 38));
  state.sparkles = Array.from({ length: sparkleCount }, () => new Sparkle());

  const dustCount = Math.round(clamp(state.atomRadius * 0.24, 50, 120));
  state.dust = Array.from({ length: dustCount }, () => ({
    angle: rand(0, Math.PI * 2),
    ring: rand(0.7, 1.34),
    radius: rand(0.4, 1.4),
    alpha: rand(0.05, 0.18)
  }));
}

function resize() {
  state.dpr = Math.min(window.devicePixelRatio || 1, 2);
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  canvas.width = Math.round(state.width * state.dpr);
  canvas.height = Math.round(state.height * state.dpr);
  canvas.style.width = `${state.width}px`;
  canvas.style.height = `${state.height}px`;
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

  state.centerX = state.width * 0.5;
  state.centerY = state.height * 0.5;
  state.atomRadius = Math.min(state.width, state.height) * 0.265;
  state.coreRadius = state.atomRadius * 0.23;

  buildScene();
}

function drawGlow(x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackground(time) {
  const bg = ctx.createRadialGradient(
    state.centerX,
    state.centerY,
    state.atomRadius * 0.18,
    state.centerX,
    state.centerY,
    state.atomRadius * 1.5
  );
  bg.addColorStop(0, 'rgba(18, 18, 20, 0.12)');
  bg.addColorStop(0.45, 'rgba(10, 12, 18, 0.58)');
  bg.addColorStop(1, 'rgba(4, 6, 10, 1)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, state.width, state.height);

  for (const dust of state.dust) {
    const wobble = 1 + 0.018 * Math.sin(time * 0.00045 + dust.angle * 7);
    const x = state.centerX + Math.cos(dust.angle) * state.atomRadius * dust.ring * wobble;
    const y = state.centerY + Math.sin(dust.angle) * state.atomRadius * dust.ring * 0.75 * wobble;
    ctx.beginPath();
    ctx.fillStyle = `rgba(255, 237, 190, ${dust.alpha})`;
    ctx.arc(x, y, dust.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOrbitThreads(time) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'lighter';

  for (const orbit of state.orbits) {
    const steps = 170;
    const phase = orbit.phase + time * orbit.speed;
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const theta = phase + (i / steps) * Math.PI * 2;
      const point = orbit.pointAt(theta, time, 0);
      if (i === 0) {
        ctx.moveTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
    }
    ctx.strokeStyle = 'rgba(255, 231, 183, 0.12)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.restore();
}

function drawCore(time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  drawGlow(state.centerX, state.centerY, state.coreRadius * 4.2, 'rgba(255, 215, 108, 0.085)');
  drawGlow(state.centerX, state.centerY, state.coreRadius * 2.2, 'rgba(255, 233, 167, 0.19)');

  const positions = state.coreNodes.map((node) => node.position(time));

  for (let i = 0; i < positions.length; i += 1) {
    const a = positions[i];
    for (let j = i + 1; j < positions.length; j += 1) {
      const b = positions[j];
      const dist = distance(a.x, a.y, b.x, b.y);
      if (dist < state.coreRadius * 0.88) {
        const alpha = (1 - dist / (state.coreRadius * 0.88)) * 0.18;
        ctx.strokeStyle = `rgba(255, 232, 178, ${alpha})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }

  for (const point of positions) {
    drawGlow(point.x, point.y, point.size * 7, `rgba(255, 226, 156, ${point.energy * 0.06})`);
    ctx.beginPath();
    ctx.fillStyle = `rgba(255, 247, 219, ${0.6 + point.energy * 0.3})`;
    ctx.arc(point.x, point.y, point.size, 0, Math.PI * 2);
    ctx.fill();
  }

  const centerPulse = 1 + 0.045 * Math.sin(time * 0.0052);
  const coreGradient = ctx.createRadialGradient(
    state.centerX,
    state.centerY,
    0,
    state.centerX,
    state.centerY,
    state.coreRadius * 1.28 * centerPulse
  );
  coreGradient.addColorStop(0, 'rgba(255, 252, 232, 0.98)');
  coreGradient.addColorStop(0.16, 'rgba(255, 238, 168, 0.92)');
  coreGradient.addColorStop(0.45, 'rgba(255, 219, 120, 0.36)');
  coreGradient.addColorStop(1, 'rgba(255, 190, 82, 0)');
  ctx.fillStyle = coreGradient;
  ctx.beginPath();
  ctx.arc(state.centerX, state.centerY, state.coreRadius * 1.28 * centerPulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawOrbitParticles(time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const orbit of state.orbits) {
    orbit.draw(time);
  }
  ctx.restore();
}

function drawSparkles(dt) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const sparkle of state.sparkles) {
    sparkle.update(dt);
    sparkle.draw();
  }
  ctx.restore();
}

function frame(now) {
  const dt = now - state.lastTime;
  state.lastTime = now;

  drawBackground(now);
  drawOrbitThreads(now);
  drawOrbitParticles(now);
  drawCore(now);
  drawSparkles(dt);

  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
resize();
requestAnimationFrame((time) => {
  state.lastTime = time;
  frame(time);
});
