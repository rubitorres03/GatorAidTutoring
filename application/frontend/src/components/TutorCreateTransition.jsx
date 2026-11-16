import { useId, useLayoutEffect, useRef, useState } from "react";
import "../stylesheet/TutorCreateTransition.css";

// Isolates the enclosed transparent counter of the actual glyph rendered with the
// browser's current font. This makes the portal match the o, not an arbitrary circle.
function getCounterImage(letter, fontStyle) {
    const size = parseFloat(fontStyle.fontSize);
    const scale = 3;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.font = `${fontStyle.fontWeight} ${size * scale}px ${fontStyle.fontFamily}`;
    const metrics = ctx.measureText("o");
    const left = metrics.actualBoundingBoxLeft;
    const right = metrics.actualBoundingBoxRight;
    const top = metrics.actualBoundingBoxAscent;
    const bottom = metrics.actualBoundingBoxDescent;
    const padding = 7 * scale;
    const inkWidth = Math.ceil(left + right);
    const inkHeight = Math.ceil(top + bottom);
    canvas.width = Math.max(1, inkWidth + padding * 2);
    canvas.height = Math.max(1, inkHeight + padding * 2);
    ctx.font = `${fontStyle.fontWeight} ${size * scale}px ${fontStyle.fontFamily}`;
    ctx.fillStyle = "black";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("o", padding + left, padding + top);

    const w = canvas.width;
    const h = canvas.height;
    const pixels = ctx.getImageData(0, 0, w, h);
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let best = [];
    // Identify enclosed empty pixels; discard empty regions touching the edges.
    for (let y = 1; y < h - 1; y += 1) {
        for (let x = 1; x < w - 1; x += 1) {
            const start = y * w + x;
            if (visited[start] || pixels.data[start * 4 + 3] > 110) continue;
            let head = 0, tail = 1, touchesEdge = false;
            queue[0] = start;
            visited[start] = 1;
            while (head < tail) {
                const cell = queue[head++];
                const cx = cell % w, cy = Math.floor(cell / w);
                if (cx === 0 || cx === w - 1 || cy === 0 || cy === h - 1) touchesEdge = true;
                for (const next of [cell - 1, cell + 1, cell - w, cell + w]) {
                    if (next < 0 || next >= w || visited[next]) continue;
                    const nx = next % w, ny = Math.floor(next / w);
                    if (Math.abs(nx - cx) + Math.abs(ny - cy) !== 1) continue;
                    if (pixels.data[next * 4 + 3] > 110) continue;
                    visited[next] = 1;
                    queue[tail++] = next;
                }
            }
            if (!touchesEdge && tail > best.length) best = Array.from(queue.subarray(0, tail));
        }
    }
    if (!best.length) return null;
    const output = ctx.createImageData(w, h);
    for (const cell of best) {
        output.data[cell * 4 + 3] = 255;
    }
    // A black opaque image makes that shape transparent in an SVG luminance mask.
    ctx.clearRect(0, 0, w, h);
    ctx.putImageData(output, 0, 0);
    return {
        url: canvas.toDataURL("image/png"),
        width: w / scale,
        height: h / scale,
        inkWidth: inkWidth / scale,
        inkHeight: inkHeight / scale,
        padding: padding / scale,
    };
}

function TutorCreateTransition({ children }) {
    const [showIntro, setShowIntro] = useState(() =>
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
    const [geometry, setGeometry] = useState(null);
    const [revealStarted, setRevealStarted] = useState(false);
    const brandRef = useRef(null);
    const letterRef = useRef(null);
    const overlayRef = useRef(null);
    const maskId = useId().replace(/:/g, "");

    useLayoutEffect(() => {
        if (!showIntro) return;
        let active = true;
        function positionLogo() {
            if (!active) return;
            const brand = brandRef.current;
            const letter = letterRef.current;
            const overlay = overlayRef.current;
            if (!brand || !letter || !overlay) return;
            const navBottom = document.querySelector(".top-bar")?.getBoundingClientRect().bottom ?? 0;
            overlay.style.top = `${Math.max(0, navBottom)}px`;
            const centerX = letter.offsetLeft + letter.offsetWidth / 2;
            const centerY = letter.offsetTop + letter.offsetHeight / 2;
            brand.style.setProperty("--o-center-x", `${centerX}px`);
            brand.style.setProperty("--o-center-y", `${centerY}px`);
            const fontStyle = getComputedStyle(letter);
            const counter = getCounterImage(letter, fontStyle);
            if (!counter) return;
            const bounds = overlay.getBoundingClientRect();
            // Brand is positioned so the center of the o is at the overlay's center.
            setGeometry({
                ...counter,
                viewportWidth: bounds.width,
                viewportHeight: bounds.height,
                x: bounds.width / 2 - counter.inkWidth / 2 - counter.padding,
                y: bounds.height / 2 - counter.inkHeight / 2 - counter.padding,
            });
        }
        positionLogo();
        window.addEventListener("resize", positionLogo);
        document.fonts?.ready.then(positionLogo);
        return () => {
            active = false;
            window.removeEventListener("resize", positionLogo);
        };
    }, [showIntro]);

    return (
        <>
            <div className={`tutor-page-stage${showIntro ? " tutor-page-pending" : ""}${revealStarted ? " tutor-page-revealing" : ""}${!showIntro && !revealStarted ? " tutor-page-no-motion" : ""}`}>
                {children}
            </div>
            {showIntro && (
                <div
                    ref={overlayRef}
                    className={`tutor-portal-overlay${geometry ? " tutor-portal-ready" : ""}`}
                    aria-hidden="true"
                    onAnimationEnd={(event) => {
                        if (event.target === event.currentTarget && event.animationName === "tutor-portal-finish") {
                            setRevealStarted(true);
                            setShowIntro(false);
                        }
                    }}
                >
                    {geometry && (
                        <svg className="tutor-portal-backdrop" viewBox={`0 0 ${geometry.viewportWidth} ${geometry.viewportHeight}`} preserveAspectRatio="none">
                            <defs>
                                <mask id={maskId} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" style={{ maskType: "luminance" }}>
                                    <rect width="100%" height="100%" fill="white" />
                                    <image
                                        className="tutor-portal-counter"
                                        href={geometry.url}
                                        x={geometry.x}
                                        y={geometry.y}
                                        width={geometry.width}
                                        height={geometry.height}
                                        style={{ transformOrigin: `${geometry.viewportWidth / 2}px ${geometry.viewportHeight / 2}px` }}
                                    />
                                </mask>
                            </defs>
                            <g mask={`url(#${maskId})`}>
                                <rect width="100%" height="100%" fill="var(--purple)" />
                                <circle className="tutor-portal-white-wave" cx={geometry.viewportWidth / 2} cy={geometry.viewportHeight / 2} r="1" fill="white" />
                            </g>
                        </svg>
                    )}
                    <div ref={brandRef} className="tutor-portal-brand">
                        <span>Gat</span><span ref={letterRef}>o</span><span>r</span><span className="tutor-portal-gold">Aid</span>
                    </div>
                </div>
            )}
        </>
    );
}

export default TutorCreateTransition;
