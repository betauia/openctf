<script lang="ts">
  import AuthField from "#components/auth/AuthField.svelte";
  import Avatar from "#components/ui/Avatar.svelte";
  import * as api from "#library/api.js";
  import { errorMessage } from "#library/utils.js";
  import { Check, KeyRound } from "lucide-svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const MIN_LENGTH = 12;

  let current = $state("");
  let next = $state("");
  let confirmation = $state("");
  let saving = $state(false);
  let saved = $state(false);
  let error = $state("");

  let problem = $derived.by(() => {
    if (next && next.length < MIN_LENGTH) return `The new password needs at least ${MIN_LENGTH} characters.`;
    if (confirmation && confirmation !== next) return "The new passwords don't match.";
    return "";
  });

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (saving || problem || !current || !next || next !== confirmation) return;
    saving = true;
    saved = false;
    error = "";
    try {
      await api.changePassword(current, next);
      current = next = confirmation = "";
      saved = true;
    } catch (e) {
      error = errorMessage(e, "Could not change the password");
    }
    saving = false;
  }
</script>

<svelte:head><title>Account | OpenCTF</title></svelte:head>

<div class="min-h-page mt-nav bg-raised text-text">
  <div class="w-full max-w-[75rem] mx-auto p-6 flex flex-col gap-4">
    <section class="card p-6 flex flex-wrap items-center gap-6">
      <Avatar name={data.user.username} size="xl" />
      <div class="flex-1 min-w-60">
        <h1 class="text-2xl font-bold text-text">{data.user.username}</h1>
        <div class="flex flex-wrap items-center gap-2 mt-2.5">
          <span class="pill text-soft">Rank #{data.user.rank}</span>
          <span class="pill font-bold text-pts bg-pts/10 border-pts/25 tabular-nums">{data.user.score} pts</span>
          <span class="pill text-soft">{data.user.role}</span>
        </div>
      </div>
    </section>

    <section class="card p-6">
      <div class="flex items-center gap-2 card-title">
        <KeyRound size="0.875rem" class="text-accent" />
        Change password
      </div>
      <p class="mt-1 mb-4 text-label text-dim">
        At least {MIN_LENGTH} characters. Other devices are signed out when it changes.
      </p>
      <form onsubmit={save}>
        <div class="grid grid-cols-3 gap-4">
          <AuthField
            id="current-password"
            label="Current password"
            type="password"
            autocomplete="current-password"
            bind:value={current}
          />
          <AuthField
            id="new-password"
            label="New password"
            type="password"
            autocomplete="new-password"
            bind:value={next}
          />
          <AuthField
            id="confirm-password"
            label="Confirm new password"
            type="password"
            autocomplete="new-password"
            bind:value={confirmation}
          />
        </div>
        <div class="flex items-center justify-end gap-3">
          {#if error || problem}
            <span class="mr-auto text-label text-wrong">{error || problem}</span>
          {:else if saved}
            <span class="mr-auto inline-flex items-center gap-1.5 text-label text-correct">
              <Check size="0.8125rem" />
              Password changed
            </span>
          {/if}
          <button
            type="submit"
            disabled={saving || !!problem || !current || !next || !confirmation}
            class="btn-primary"
          >
            {saving ? "Saving..." : "Change password"}
          </button>
        </div>
      </form>
    </section>
  </div>
</div>
