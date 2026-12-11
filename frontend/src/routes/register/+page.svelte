<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import AuthCard from "#components/auth/AuthCard.svelte";
  import AuthField from "#components/auth/AuthField.svelte";
  import * as api from "#library/api/api.js";
  import { afterLogin } from "#library/api/redirect.js";
  import { errorMessage } from "#library/utils.js";

  let username = $state("");
  let email = $state("");
  let password = $state("");
  let error = $state("");
  let busy = $state(false);

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    busy = true;
    error = "";
    try {
      await api.register({ username: username.trim(), email, password });
      await goto(afterLogin(page.url), { refreshAll: true });
    } catch (e) {
      error = errorMessage(e, "Registration failed");
      busy = false;
    }
  }
</script>

<svelte:head><title>Register | OpenCTF</title></svelte:head>

<AuthCard
  title="Create account"
  {error}
  {busy}
  submitLabel="Create account"
  switchText="Already have an account?"
  switchLabel="Sign in"
  switchHref="/login"
  onsubmit={submit}
>
  <AuthField
    id="username"
    label="Username"
    type="text"
    autocomplete="username"
    minlength={5}
    maxlength={32}
    placeholder="5–32 characters"
    bind:value={username}
  />
  <AuthField
    id="email"
    label="Email"
    type="email"
    autocomplete="email"
    placeholder="you@example.com"
    bind:value={email}
  />
  <AuthField
    id="password"
    label="Password"
    type="password"
    autocomplete="new-password"
    minlength={12}
    placeholder="At least 12 characters"
    bind:value={password}
  />
</AuthCard>
