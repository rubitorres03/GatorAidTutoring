import { useEffect, useRef, useState } from "react";
import "../stylesheet/ParticleBackground.css";

const PARTICLES_PER_LAYER = 75;
const FOCUS_HOLD_MS = 5000;
const SCATTER_DURATION_MS = 2250;
const STORAGE_KEY = "gatoraid-particles-disabled";
const CONTENT_SELECTOR = [
  "a", "button", "input", "textarea", "select", "label", "fieldset", "legend",
  "h1", "h2", "h3", "h4", "h5", "h6", "p", "li", "table", "img", "svg",
  "[role='button']", "[role='link']", "[role='radio']", "[role='textbox']",
  "[class*='card']", "[class*='panel']", ".top-bar", ".create-tutor-fieldset",
  ".tutor-bio-viewport", ".create-tutor-actions", ".create-tutor-options",
].join(", ");

function getSavedDisabled() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function ParticleBackground() {
  const layerRef = useRef(null);
  const steadyCanvasRef = useRef(null);
  const fadeCanvasRef = useRef(null);
  const controlsRef = useRef(null);
  const [disabled, setDisabled] = useState(getSavedDisabled);

  useEffect(() => {
    const layer = layerRef.current;
    const canvases = [steadyCanvasRef.current, fadeCanvasRef.current];
    const contexts = canvases.map((canvas) => canvas?.getContext("2d", { alpha: true }));
    if (!layer || contexts.some((context) => !context)) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const particles = [[], []];
    let width = 0;
    let height = 0;
    let frameId = 0;
    let lastTime = 0;
    let lastFocusTime = -Infinity;
    let releaseTimeout = 0;
    let focusMode = false;
    let speedFactor = 1;
    let sizeFactor = 1;
    let mode = getSavedDisabled() ? "off" : "on";
    let scatterStart = 0;

    layer.classList.toggle("gator-particles-off", mode === "off");

    function populate() {
      for (const group of particles) {
        group.length = 0;
        for (let i = 0; i < PARTICLES_PER_LAYER; i += 1) {
          group.push({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: 2 + Math.random() * 3.5,
            vx: (Math.random() - 0.5) * 1.7,
            vy: (Math.random() - 0.5) * 1.7,
            alpha: 0.25 + Math.random() * 0.34,
            scatterX: 0,
            scatterY: 0,
            startX: 0,
            startY: 0,
          });
        }
      }
    }

    function clear() {
      contexts.forEach((ctx) => ctx.clearRect(0, 0, width, height));
    }

    function draw(delta = 0, progress = null) {
      contexts.forEach((ctx, index) => {
        ctx.clearRect(0, 0, width, height);
        for (const particle of particles[index]) {
          if (progress !== null) {
            // Fast launch, then ease out as particles leave the viewport.
            const travel = 1 - (1 - progress) ** 3;
            particle.x = particle.startX + (particle.scatterX - particle.startX) * travel;
            particle.y = particle.startY + (particle.scatterY - particle.startY) * travel;
          } else if (delta) {
            particle.x += particle.vx * delta;
            particle.y += particle.vy * delta;
            if (particle.x - particle.radius < 0) {
              particle.x = particle.radius;
              particle.vx = Math.abs(particle.vx);
            }
            if (particle.x + particle.radius > width) {
              particle.x = width - particle.radius;
              particle.vx = -Math.abs(particle.vx);
            }
            if (particle.y - particle.radius < 0) {
              particle.y = particle.radius;
              particle.vy = Math.abs(particle.vy);
            }
            if (particle.y + particle.radius > height) {
              particle.y = height - particle.radius;
              particle.vy = -Math.abs(particle.vy);
            }
          }
          ctx.fillStyle = `rgba(68, 44, 139, ${particle.alpha})`;
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.radius * sizeFactor, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    function resize() {
      const previousWidth = width;
      const previousHeight = height;
      width = window.innerWidth;
      height = window.innerHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvases.forEach((canvas, index) => {
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        contexts[index].setTransform(scale, 0, 0, scale, 0, 0);
      });
      if (!particles[0].length) populate();
      else particles.flat().forEach((particle) => {
        particle.x *= width / (previousWidth || width);
        particle.y *= height / (previousHeight || height);
      });
      if (mode === "on") draw();
      else if (mode === "off") clear();
    }

    function setBlurred(value) {
      focusMode = value;
      layer.classList.toggle("gator-particles-focused", value);
    }

    function releaseFocus() {
      releaseTimeout = 0;
      if (mode !== "on") return;
      const remaining = FOCUS_HOLD_MS - (performance.now() - lastFocusTime);
      if (remaining > 0) {
        releaseTimeout = window.setTimeout(releaseFocus, remaining);
      } else {
        setBlurred(false);
      }
    }

    function markFocus() {
      if (mode !== "on") return;
      lastFocusTime = performance.now();
      if (!focusMode) setBlurred(true);
      window.clearTimeout(releaseTimeout);
      releaseTimeout = window.setTimeout(releaseFocus, FOCUS_HOLD_MS);
    }

    function startScatter(timestamp) {
      mode = "scatter";
      scatterStart = timestamp;
      window.clearTimeout(releaseTimeout);
      setBlurred(false);
      speedFactor = 1;
      sizeFactor = 1;
      layer.classList.add("gator-particles-scattering");
      layer.classList.remove("gator-particles-off");
      const centerX = width / 2;
      const centerY = height / 2;
      const distance = Math.hypot(width, height) + 120;
      particles.flat().forEach((particle) => {
        particle.startX = particle.x;
        particle.startY = particle.y;
        // Push each dot outward from the viewport center, with a slight randomized spread.
        const direction = Math.atan2(particle.y - centerY, particle.x - centerX)
          + (Math.random() - 0.5) * 0.55;
        particle.scatterX = centerX + Math.cos(direction) * distance;
        particle.scatterY = centerY + Math.sin(direction) * distance;
      });
    }

    function animate(timestamp) {
      const elapsed = lastTime ? Math.min((timestamp - lastTime) / 16.667, 2) : 1;
      lastTime = timestamp;

      if (mode === "scatter") {
        const progress = Math.min((timestamp - scatterStart) / SCATTER_DURATION_MS, 1);
        if (progress >= 1) {
          mode = "off";
          layer.classList.add("gator-particles-off");
          layer.classList.remove("gator-particles-scattering");
          clear();
          frameId = 0;
          return;
        }
        draw(0, progress);
      } else if (mode === "on") {
        speedFactor += ((focusMode ? 0.4 : 1) - speedFactor) * Math.min(1, elapsed * 0.09);
        sizeFactor += ((focusMode ? 3 : 1) - sizeFactor) * Math.min(1, elapsed * 0.18);
        draw(elapsed * speedFactor);
      } else {
        frameId = 0;
        return;
      }
      frameId = window.requestAnimationFrame(animate);
    }

    function syncAnimation() {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
      lastTime = 0;
      if (document.hidden || mode === "off") {
        if (mode === "off") clear();
        return;
      }
      if (reducedMotion.matches) {
        if (mode === "scatter") {
          mode = "off";
          layer.classList.add("gator-particles-off");
          layer.classList.remove("gator-particles-scattering");
          clear();
        } else {
          draw();
        }
      } else {
        frameId = window.requestAnimationFrame(animate);
      }
    }

    controlsRef.current = {
      setDisabled(nextDisabled) {
        if (nextDisabled) {
          if (mode === "off" || mode === "scatter") return;
          if (reducedMotion.matches) {
            mode = "off";
            setBlurred(false);
            layer.classList.add("gator-particles-off");
            clear();
          } else {
            startScatter(performance.now());
            syncAnimation();
          }
        } else {
          if (mode === "on") return;
          mode = "on";
          layer.classList.remove("gator-particles-off", "gator-particles-scattering");
          setBlurred(false);
          speedFactor = 1;
          sizeFactor = 1;
          populate();
          syncAnimation();
        }
      },
    };

    function onPointerMove(event) {
      if (event.pointerType !== "touch" && event.target instanceof Element
          && event.target.closest(CONTENT_SELECTOR)) markFocus();
    }

    function onFocus(event) {
      if (event.target instanceof Element && event.target.closest(CONTENT_SELECTOR)) markFocus();
    }

    resize();
    syncAnimation();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", syncAnimation);
    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("focusin", onFocus);
    reducedMotion.addEventListener("change", syncAnimation);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(releaseTimeout);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", syncAnimation);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("focusin", onFocus);
      reducedMotion.removeEventListener("change", syncAnimation);
      controlsRef.current = null;
    };
  }, []);

  function handleToggle(event) {
    const nextDisabled = event.target.checked;
    setDisabled(nextDisabled);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(nextDisabled));
    } catch {
      // toggle remains usable even when storage unavail
    }
    controlsRef.current?.setDisabled(nextDisabled);
  }

  return (
    <>
      <div ref={layerRef} className="gator-particles" aria-hidden="true">
        <canvas ref={steadyCanvasRef} className="gator-particles-canvas gator-particles-steady" />
        <canvas ref={fadeCanvasRef} className="gator-particles-canvas gator-particles-fade" />
      </div>
      <aside className="rfc-wrapper" aria-label="Particle background controls">
        <div className="rfc-flood-case">
          <div className="rfc-flood-wave" aria-hidden="true" />
          <div className="rfc-flood-content">
            <span className="rfc-status-label">BACKGROUND EFFECTS</span>
            <span className="rfc-status-text">{disabled ? "PARTICLES OFF" : "PARTICLES ON"}</span>
            <div className="rfc-toggle-wrapper">
              <input
                type="checkbox"
                id="rfc-flood-check"
                checked={disabled}
                onChange={handleToggle}
                aria-label="Turn off background particles"
              />
              <label htmlFor="rfc-flood-check" className="rfc-toggle-label">
                <span className="rfc-toggle-ball" />
              </label>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export default ParticleBackground;
