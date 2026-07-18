const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const revealItems = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -5%" },
  );

  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

window.addEventListener(
  "load",
  () => document.querySelector(".hero__copy")?.classList.add("is-visible"),
  { once: true },
);

class AmbientField {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d", { alpha: true });
    this.particles = [];
    this.pointer = { x: 0, y: 0 };
    this.scroll = 0;
    this.animationFrame = null;
    this.lastTime = 0;

    this.resize = this.resize.bind(this);
    this.render = this.render.bind(this);
    this.handlePointer = this.handlePointer.bind(this);
    this.handleScroll = this.handleScroll.bind(this);

    this.resize();
    window.addEventListener("resize", this.resize, { passive: true });
    window.addEventListener("pointermove", this.handlePointer, { passive: true });
    window.addEventListener("scroll", this.handleScroll, { passive: true });
    this.animationFrame = requestAnimationFrame(this.render);
  }

  createParticle(index) {
    const palette = [
      [183, 154, 97],
      [116, 120, 90],
      [183, 154, 97],
      [156, 47, 40],
    ];
    const color = palette[index % palette.length];

    return {
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      radius: Math.random() * 1.7 + 0.45,
      alpha: Math.random() * 0.2 + 0.08,
      speed: Math.random() * 0.08 + 0.025,
      drift: (Math.random() - 0.5) * 0.09,
      phase: Math.random() * Math.PI * 2,
      color,
    };
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const count = this.width < 720 ? 30 : 54;
    this.particles = Array.from({ length: count }, (_, index) => this.createParticle(index));
    this.updateBotanicalPosition();
  }

  handlePointer(event) {
    this.pointer.x = event.clientX / this.width - 0.5;
    this.pointer.y = event.clientY / this.height - 0.5;
    document.documentElement.style.setProperty("--pointer-x", this.pointer.x.toFixed(3));
    document.documentElement.style.setProperty("--pointer-y", this.pointer.y.toFixed(3));
    this.updateBotanicalPosition();
  }

  handleScroll() {
    this.scroll = window.scrollY;
    this.updateBotanicalPosition();
  }

  updateBotanicalPosition() {
    const scrollRange = Math.max(document.documentElement.scrollHeight - this.height, 1);
    const scrollProgress = Math.min(Math.max(this.scroll / scrollRange, 0), 1);
    const x = this.pointer.x * -12;
    const y = (scrollProgress - 0.5) * 38 + this.pointer.y * -6;

    document.documentElement.style.setProperty("--botanical-x", `${x.toFixed(1)}px`);
    document.documentElement.style.setProperty("--botanical-y", `${y.toFixed(1)}px`);
  }

  render(time) {
    const delta = Math.min((time - this.lastTime) / 16.67 || 1, 2);
    this.lastTime = time;
    this.context.clearRect(0, 0, this.width, this.height);

    this.particles.forEach((particle, index) => {
      particle.phase += 0.007 * delta;
      particle.y -= particle.speed * delta;
      particle.x += (particle.drift + Math.sin(particle.phase) * 0.025) * delta;

      if (particle.y < -12) {
        particle.y = this.height + 12;
        particle.x = Math.random() * this.width;
      }
      if (particle.x < -12) particle.x = this.width + 12;
      if (particle.x > this.width + 12) particle.x = -12;

      const parallaxX = this.pointer.x * (index % 5) * 1.1;
      const parallaxY = this.pointer.y * (index % 4) * 0.7 + (this.scroll % 500) * 0.008;
      const pulse = 0.72 + Math.sin(particle.phase * 1.7) * 0.28;
      const [red, green, blue] = particle.color;

      this.context.beginPath();
      this.context.arc(
        particle.x + parallaxX,
        particle.y + parallaxY,
        particle.radius * pulse,
        0,
        Math.PI * 2,
      );
      this.context.fillStyle = `rgba(${red}, ${green}, ${blue}, ${particle.alpha * pulse})`;
      this.context.fill();
    });

    this.animationFrame = requestAnimationFrame(this.render);
  }

  destroy() {
    cancelAnimationFrame(this.animationFrame);
    window.removeEventListener("resize", this.resize);
    window.removeEventListener("pointermove", this.handlePointer);
    window.removeEventListener("scroll", this.handleScroll);
    this.context.clearRect(0, 0, this.width, this.height);
  }
}

const canvas = document.querySelector(".ambient-canvas");
let ambientField = null;

const syncAmbientMotion = () => {
  if (reduceMotion.matches) {
    ambientField?.destroy();
    ambientField = null;
  } else if (!ambientField && canvas) {
    ambientField = new AmbientField(canvas);
  }
};

syncAmbientMotion();
reduceMotion.addEventListener?.("change", syncAmbientMotion);
