<script lang="ts">
  import type { PublicSettings } from "#library/types.js";
  import { formatDateTime, pad2 } from "#library/utils.js";
  import { Clock } from "lucide-svelte";

  let { settings }: { settings: PublicSettings | null } = $props();

  let now = $state(Date.now());

  let clock = $derived.by(() => {
    const start = settings?.ctf_start ? Date.parse(settings.ctf_start) : null;
    const end = settings?.ctf_end ? Date.parse(settings.ctf_end) : null;
    if (start !== null && now < start) {
      return {
        label: "Starts in",
        value: countdown(start - now),
        sub: `Starts ${formatDateTime(start)}`,
        tone: "text-[#26c6da]",
      };
    }
    if (end === null) {
      return { label: "Time left", value: "—", sub: "", tone: "text-text/45" };
    }
    if (now < end) {
      const remaining = end - now;
      const tone = remaining < 10 * 60_000 ? "text-wrong" : remaining < 60 * 60_000 ? "text-[#ffa726]" : "text-correct";
      return {
        label: "Time left",
        value: countdown(remaining),
        sub: `Ends ${formatDateTime(end)}`,
        tone,
      };
    }
    return {
      label: "Time left",
      value: "Ended",
      sub: `Ended ${formatDateTime(end)}`,
      tone: "text-text/30",
    };
  });

  $effect(() => {
    const timer = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(timer);
  });

  function countdown(ms: number) {
    const seconds = Math.floor(ms / 1000);
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const clock = [hours, minutes, seconds % 60].map(pad2).join(":");
    return days > 0 ? `${days}d ${clock}` : clock;
  }
</script>

<div class="min-w-0 card px-4 py-3">
  <div class="flex items-center gap-1.5 text-label transition-colors duration-300 {clock.tone}">
    <Clock size="0.75rem" />
    {clock.label}
  </div>
  <div class="mt-1 text-xl font-bold text-text tabular-nums truncate">
    {clock.value}
  </div>
  <div class="mt-0.5 text-label text-muted-text/60 truncate">{clock.sub}</div>
</div>
