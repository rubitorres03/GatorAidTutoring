import { useEffect, useRef } from "react";
import "../stylesheet/ParticleBackground.css";

const PARTICLE_COUNT = 150;
const CONTENT_SELECTOR = [
    "a", "button", "input", "textarea", "select", "label", "fieldset", "legend",
    "h1", "h2", "h3", "h4", "h5", "h6", "p", "li", "table", "img", "svg",
    "[role='button']", "[role='link']", "[role='radio']", "[role='textbox']",
    "[class*='card']", "[class*='panel']", ".top-bar", ".create-tutor-fieldset",
    ".tutor-bio-viewport", ".create-tutor-actions", ".create-tutor-options"
].join(", ");

function ParticleBackground() {
    const canvasRef = useRef(null);
    const layerRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const layer = layerRef.current;
        const ctx = canvas?.getContext("2d", { alpha: true });
        if (!canvas || !layer || !ctx) return;

        const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
        const particles = [];
        let frame = 0;
        let width = 0;
        let height = 0;
        let lastTime = 0;
        let motionEnabled = !motionPreference.matches;
        let visible = !document.hidden;

        const addParticles = () => {
            particles.length = 0;
            for (let i = 0; i < PARTICLE_COUNT; i += 1) {
                particles.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    radius: 2 + Math.random() * 3.5,
                    vx: (Math.random() - 0.5) * 1.7,
                    vy: (Math.random() - 0.5) * 1.7,
                    alpha: 0.2 + Math.random() * 0.33,
                });
            }
        };

        const resize = () => {
            const oldWidth = width;
            const oldHeight = height;
            width = window.innerWidth;
            height = window.innerHeight;
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            if (particles.length === 0) addParticles();
            else particles.forEach(particle => {
                particle.x *= width / (oldWidth || width);
                particle.y *= height / (oldHeight || height);
            });
            draw(0);
        };

        const draw = (step) => {
            ctx.clearRect(0, 0, width, height);
            for (const p of particles) {
                if (step) {
                    p.x += p.vx * step;
                    p.y += p.vy * step;
                    if (p.x - p.radius < 0) { p.x = p.radius; p.vx = Math.abs(p.vx); }
                    if (p.x + p.radius > width) { p.x = width - p.radius; p.vx = -Math.abs(p.vx); }
                    if (p.y - p.radius < 0) { p.y = p.radius; p.vy = Math.abs(p.vy); }
                    if (p.y + p.radius > height) { p.y = height - p.radius; p.vy = -Math.abs(p.vy); }
                }
                ctx.fillStyle = `rgba(68, 44, 139, ${p.alpha})`; // --purple from index.css
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fill();
            }
        };

        const animate = (time) => {
            const elapsed = lastTime ? Math.min((time - lastTime) / 16.667, 2) : 1;
            lastTime = time;
            draw(elapsed);
            frame = window.requestAnimationFrame(animate);
        };

        const syncAnimation = () => {
            window.cancelAnimationFrame(frame);
            frame = 0;
            lastTime = 0;
            motionEnabled = !motionPreference.matches;
            visible = !document.hidden;
            if (motionEnabled && visible) frame = window.requestAnimationFrame(animate);
            else draw(0);
        };

        const setBlurFromTarget = (target) => {
            if (!(target instanceof Element)) return;
            const hoveredContent = Boolean(target.closest(CONTENT_SELECTOR));
            layer.classList.toggle("gator-particles-blurred", hoveredContent);
        };
        const onPointerMove = (event) => {
            if (event.pointerType === "touch") return;
            setBlurFromTarget(event.target);
        };
        const onPointerOut = (event) => {
            if (!event.relatedTarget) layer.classList.remove("gator-particles-blurred");
        };
        const onFocus = (event) => setBlurFromTarget(event.target);
        const onBlur = () => layer.classList.remove("gator-particles-blurred");

        resize();
        syncAnimation();
        window.addEventListener("resize", resize);
        document.addEventListener("visibilitychange", syncAnimation);
        document.addEventListener("pointermove", onPointerMove, { passive: true });
        document.addEventListener("pointerout", onPointerOut);
        document.addEventListener("focusin", onFocus);
        window.addEventListener("blur", onBlur);
        motionPreference.addEventListener("change", syncAnimation);
        return () => {
            window.cancelAnimationFrame(frame);
            window.removeEventListener("resize", resize);
            document.removeEventListener("visibilitychange", syncAnimation);
            document.removeEventListener("pointermove", onPointerMove);
            document.removeEventListener("pointerout", onPointerOut);
            document.removeEventListener("focusin", onFocus);
            window.removeEventListener("blur", onBlur);
            motionPreference.removeEventListener("change", syncAnimation);
        };
    }, []);

    return (
        <div ref={layerRef} className="gator-particles" aria-hidden="true">
            <canvas ref={canvasRef} className="gator-particles-canvas" />
        </div>
    );
}

export default ParticleBackground;
