const COLORS = ["var(--accent-color)", "var(--color-correct)", "var(--pts-color)"];

export function confetti(origin: DOMRect) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const x = `${origin.left + origin.width / 2}px`;
  const y = `${origin.top + origin.height / 2}px`;
  for (let i = 0; i < 40; i++) {
    const piece = document.createElement("div");
    piece.className = "fixed pointer-events-none z-[200] w-1.5 h-2.5 rounded-[1px]";
    piece.style.left = x;
    piece.style.top = y;
    piece.style.background = COLORS[i % COLORS.length];
    document.body.append(piece);

    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9;
    const speed = 120 + Math.random() * 160;
    const dx = Math.cos(angle) * speed;
    const dy = Math.sin(angle) * speed;
    const spin = (Math.random() - 0.5) * 1080;
    piece
      .animate(
        [
          { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
          { transform: `translate(${dx}px, ${dy}px) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.35 },
          { transform: `translate(${dx * 1.4}px, ${dy + 260}px) rotate(${spin}deg)`, opacity: 0 },
        ],
        { duration: 1900 + Math.random() * 700, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" },
      )
      .finished.then(() => piece.remove());
  }
}
