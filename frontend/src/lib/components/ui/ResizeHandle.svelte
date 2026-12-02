<script lang="ts">
  type Props = {
    axis: "x" | "y";
    label: string;
    onresize: (delta: number) => void;
    onreset: () => void;
  };
  let { axis, label, onresize, onreset }: Props = $props();

  const KEY_STEP = 24;

  let dragging = $state(false);
  let last = 0;

  function position(event: PointerEvent) {
    return axis === "x" ? event.clientX : event.clientY;
  }

  function start(event: PointerEvent) {
    if (event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    dragging = true;
    last = position(event);
  }

  function move(event: PointerEvent) {
    if (!dragging) return;
    const current = position(event);
    onresize(current - last);
    last = current;
  }

  function nudge(event: KeyboardEvent) {
    const forward = axis === "x" ? "ArrowRight" : "ArrowDown";
    const back = axis === "x" ? "ArrowLeft" : "ArrowUp";
    if (event.key !== forward && event.key !== back) return;
    event.preventDefault();
    onresize(event.key === forward ? KEY_STEP : -KEY_STEP);
  }
</script>

<button
  type="button"
  aria-label="{label}. Drag or use the arrow keys, double-click to reset."
  onpointerdown={start}
  onpointermove={move}
  onlostpointercapture={() => (dragging = false)}
  ondblclick={onreset}
  onkeydown={nudge}
  class={[
    "group flex items-center justify-center shrink-0 touch-none outline-none",
    axis === "x" ? "w-6 cursor-col-resize" : "h-6 cursor-row-resize",
  ]}
>
  <span
    class={[
      "rounded-full transition-colors group-hover:bg-accent/60 group-focus-visible:bg-accent",
      axis === "x" ? "w-0.5 h-12" : "h-0.5 w-12",
      dragging ? "bg-accent" : "bg-text/0",
    ]}
  ></span>
</button>
