"use client";

import { useEffect, useRef } from "react";

export function Starfield() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        if (!canvas || !context) return;

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let animationFrameId = 0;
        let visible = !document.hidden;
        let lastFrame = 0;
        let stars: Array<{ x: number; y: number; size: number; velocity: number }> = [];

        const initialize = () => {
            const devicePixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
            const width = window.innerWidth;
            const height = window.innerHeight;
            canvas.width = Math.floor(width * devicePixelRatio);
            canvas.height = Math.floor(height * devicePixelRatio);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
            const density = width < 640 ? 24_000 : 16_000;
            const count = Math.min(120, Math.floor((width * height) / density));
            stars = Array.from({ length: count }, () => ({
                x: Math.random() * width,
                y: Math.random() * height,
                size: Math.random() * 1.3 + 0.2,
                velocity: Math.random() * 0.12 + 0.04,
            }));
        };

        const render = (timestamp: number, advance: boolean) => {
            const width = window.innerWidth;
            const height = window.innerHeight;
            context.clearRect(0, 0, width, height);
            context.fillStyle = "rgba(255, 255, 255, 0.72)";
            for (const star of stars) {
                context.beginPath();
                context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
                context.fill();
                if (advance) {
                    star.y -= star.velocity * Math.min(timestamp - lastFrame, 34);
                    if (star.y < -2) {
                        star.y = height + 2;
                        star.x = Math.random() * width;
                    }
                }
            }
        };

        const draw = (timestamp: number) => {
            if (!visible) return;
            const shouldAdvance = !reducedMotion.matches && timestamp - lastFrame >= 33;
            if (shouldAdvance || lastFrame === 0) {
                render(timestamp, shouldAdvance);
                lastFrame = timestamp;
            }
            animationFrameId = window.requestAnimationFrame(draw);
        };

        const restart = () => {
            window.cancelAnimationFrame(animationFrameId);
            lastFrame = 0;
            if (visible) animationFrameId = window.requestAnimationFrame(draw);
        };
        const handleVisibility = () => {
            visible = !document.hidden;
            restart();
        };
        const handleMotion = () => {
            render(performance.now(), false);
            restart();
        };

        initialize();
        restart();
        window.addEventListener("resize", initialize, { passive: true });
        document.addEventListener("visibilitychange", handleVisibility);
        reducedMotion.addEventListener("change", handleMotion);

        return () => {
            window.cancelAnimationFrame(animationFrameId);
            window.removeEventListener("resize", initialize);
            document.removeEventListener("visibilitychange", handleVisibility);
            reducedMotion.removeEventListener("change", handleMotion);
        };
    }, []);

    return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 opacity-40" />;
}
