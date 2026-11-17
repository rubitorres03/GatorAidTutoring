import { useEffect, useRef } from "react";
import "../stylesheet/ParticleBackground.css";

const PARTICLES_PER_LAYER = 75;
const CONTENT_SELECTOR = [
    "a", "button", "input", "textarea", "select", "label", "fieldset", "legend",
    "h1", "h2", "h3", "h4", "h5", "h6", "p", "li", "table", "img", "svg",
    "[role='button']", "[role='link']", "[role='radio']", "[role='textbox']",
    "[class*='card']", "[class*='panel']", ".top-bar", ".create-tutor-fieldset",
    ".tutor-bio-viewport", ".create-tutor-actions", ".create-tutor-options",
].join(", ");

function ParticleBackground() {
    const layerRef = useRef(null);
    const steadyCanvasRef = useRef(null);
    const fadeCanvasRef = useRef(null);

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
        let focusMode = false;
        let speedFactor = 1;
        let sizeFactor = 1;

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
                    });
                }
            }
        }

        function draw(delta = 0) {
            contexts.forEach((ctx, index) => {
                ctx.clearRect(0, 0, width, height);
                for (const particle of particles[index]) {
                    if (delta) {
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
                    ctx.arc(
                        particle.x,
                        particle.y,
                        particle.radius * sizeFactor,
                        0,
                        Math.PI * 2
                    );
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
            draw();
        }

        function animate(timestamp) {
            const elapsed = lastTime ? Math.min((timestamp - lastTime) / 16.667, 2) : 1;
            lastTime = timestamp;
            // ease speed down + back up w/o interrupting the particles
            speedFactor += ((focusMode ? 0.4 : 1) - speedFactor) * Math.min(1, elapsed * 0.09);
            sizeFactor += ((focusMode ? 3 : 1) - sizeFactor) * Math.min(1, elapsed * 0.18);
            draw(elapsed * speedFactor);
            frameId = window.requestAnimationFrame(animate);
        }

        function syncAnimation() {
            window.cancelAnimationFrame(frameId);
            frameId = 0;
            lastTime = 0;
            if (!document.hidden && !reducedMotion.matches) {
                frameId = window.requestAnimationFrame(animate);
            } else {
                draw();
            }
        }

        function setFocused(target) {
            if (!(target instanceof Element)) return;
            focusMode = Boolean(target.closest(CONTENT_SELECTOR));
            layer.classList.toggle("gator-particles-focused", focusMode);
        }

        function onPointerMove(event) {
            if (event.pointerType !== "touch") setFocused(event.target);
        }

        function onPointerLeave(event) {
            if (!event.relatedTarget) {
                focusMode = false;
                layer.classList.remove("gator-particles-focused");
            }
        }

        function onFocus(event) { setFocused(event.target); }
        function onWindowBlur() {
            focusMode = false;
            layer.classList.remove("gator-particles-focused");
        }

        resize();
        syncAnimation();
        window.addEventListener("resize", resize);
        document.addEventListener("visibilitychange", syncAnimation);
        document.addEventListener("pointermove", onPointerMove, { passive: true });
        document.addEventListener("pointerout", onPointerLeave);
        document.addEventListener("focusin", onFocus);
        window.addEventListener("blur", onWindowBlur);
        reducedMotion.addEventListener("change", syncAnimation);

        return () => {
            window.cancelAnimationFrame(frameId);
            window.removeEventListener("resize", resize);
            document.removeEventListener("visibilitychange", syncAnimation);
            document.removeEventListener("pointermove", onPointerMove);
            document.removeEventListener("pointerout", onPointerLeave);
            document.removeEventListener("focusin", onFocus);
            window.removeEventListener("blur", onWindowBlur);
            reducedMotion.removeEventListener("change", syncAnimation);
        };
    }, []);

    return (
        <div ref={layerRef} className="gator-particles" aria-hidden="true">
            <canvas ref={steadyCanvasRef} className="gator-particles-canvas gator-particles-steady" />
            <canvas ref={fadeCanvasRef} className="gator-particles-canvas gator-particles-fade" />
        </div>
    );
}

export default ParticleBackground;
