<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import AuthCard from "#components/auth/AuthCard.svelte";
  import AuthField from "#components/auth/AuthField.svelte";
  import * as api from "#library/api.js";
  import { afterLogin, SIGN_IN_REASONS } from "#library/redirect.js";
  import { errorMessage } from "#library/utils.js";

  let username = $state("");
  let password = $state("");
  let error = $state("");
  let busy = $state(false);

  let reason = $derived(SIGN_IN_REASONS[page.url.searchParams.get("reason") ?? ""]);

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    busy = true;
    error = "";
    try {
      await api.login({ username: username.trim(), password });
      await goto(afterLogin(page.url), { refreshAll: true });
    } catch (e) {
      error = errorMessage(e, "Login failed");
      busy = false;
    }
  }
</script>

<svelte:head><title>Login | OpenCTF</title></svelte:head>

<AuthCard
  title="Sign in"
  notice={reason}
  {error}
  {busy}
  submitLabel="Sign in"
  switchText="No account?"
  switchLabel="Register"
  switchHref="/register"
  onsubmit={submit}
>
  <AuthField id="username" label="Username" type="text" autocomplete="username" bind:value={username} />
  <AuthField id="password" label="Password" type="password" autocomplete="current-password" bind:value={password} />
</AuthCard>
