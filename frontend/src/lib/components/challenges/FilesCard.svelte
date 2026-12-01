<script lang="ts">
  import * as api from "#library/api.js";
  import type { ChallengeFile } from "#library/types.js";
  import { errorMessage } from "#library/utils.js";
  import { Download, File } from "lucide-svelte";

  let {
    challengeId,
    files,
    admin = false,
  }: { challengeId: string; files: ChallengeFile[]; admin?: boolean } = $props();

  let error = $state("");

  async function download(file: ChallengeFile) {
    error = "";
    try {
      await api.downloadFile(challengeId, file, admin);
    } catch (e) {
      error = errorMessage(e, "Download failed.");
    }
  }
</script>

<div class="overflow-hidden card">
  <div class="py-3 px-3.5">
    <div class="text-body font-semibold text-muted-text">Files</div>
    <div class="mt-0.5 text-label text-text/32">Required files for this challenge</div>
  </div>
  <div class="flex flex-col gap-1 px-3.5 pb-3">
    {#each files as file (file.id)}
      <button
        onclick={() => download(file)}
        class="group flex items-center justify-between rounded py-1.75 px-2.5 text-xs leading-4 cursor-pointer
          border border-border-subtle bg-text/4 text-text/60 transition-colors duration-150
          hover:bg-text/8 hover:text-text/90"
      >
        <span class="inline-flex items-center gap-1.5 font-mono">
          <File size="0.8125rem" />
          {file.filename}
        </span>
        <span class="flex items-center text-text/30 transition-colors duration-150 group-hover:text-text/70">
          <Download size="0.8125rem" />
        </span>
      </button>
    {/each}
    {#if error}
      <div class="text-label text-wrong">{error}</div>
    {/if}
  </div>
</div>
