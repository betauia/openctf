import type {
  ActivityEntry,
  AdminChallenge,
  AdminTeam,
  Challenge,
  ChallengeFile,
  Comparison,
  Instance,
  MemberDetail,
  MyTeam,
  Progress,
  Player,
  PublicSettings,
  ScoreSeries,
  Solve,
  SolveEvent,
  Stats,
  SubmitResult,
  Team,
  User,
} from "#library/types.js";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type Ok = { ok: boolean };

function send(method: Method, path: string, body?: unknown, signal?: AbortSignal) {
  const json =
    body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
  return fetch(`/api${path}`, { method, signal, ...json });
}

let pendingRefresh: Promise<boolean> | null = null;

function refreshSession() {
  pendingRefresh ??= send("POST", "/auth/refresh")
    .then((response) => response.ok)
    .finally(() => (pendingRefresh = null));
  return pendingRefresh;
}

async function authed(method: Method, path: string, body?: unknown, signal?: AbortSignal) {
  let response = await send(method, path, body, signal);

  if (response.status === 401 && path !== "/auth/login" && (await refreshSession())) {
    response = await send(method, path, body, signal);
  }

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const message = body.detail ?? body.error ?? `${method} /api${path} failed with ${response.status}`;
    throw new ApiError(response.status, message);
  }
  return response;
}

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  const response = await authed(method, path, body);
  return response.status === 204 ? (undefined as T) : response.json();
}

const get = <T>(path: string) => request<T>("GET", path);
const post = <T>(path: string, body?: unknown) => request<T>("POST", path, body);
const put = <T>(path: string, body: unknown) => request<T>("PUT", path, body);
const patch = <T>(path: string, body: unknown) => request<T>("PATCH", path, body);
const del = <T>(path: string) => request<T>("DELETE", path);

export const login = (body: { username: string; password: string }) =>
  post<{ id: string; username: string }>("/auth/login", body);
export const register = (body: { username: string; email: string; password: string }) =>
  post<{ id: string; username: string }>("/auth/register", body);
export const logout = () => post<Ok>("/auth/logout");
export const me = () => get<User>("/auth/me");
export const changePassword = (current_password: string, new_password: string) =>
  put<Ok>("/auth/password", { current_password, new_password });
export const stats = () => get<Stats>("/challenges/stats");
export const mySolves = () => get<string[]>("/auth/solves");

export const listTeams = () => get<Team[]>("/teams?limit=100");
export const myTeam = () => get<MyTeam>("/teams/mine");
export const createTeam = (name: string) => post<{ id: string }>("/teams", { name });
export const joinTeam = (invite_code: string) => post<Ok>("/teams/join", { invite_code });
export const leaveTeam = () => post<Ok>("/teams/mine/leave");
export const updateTeam = (body: { name?: string; regenerate_invite?: boolean }) =>
  patch<Ok & { invite_code?: string }>("/teams/mine", body);
export const transferCaptain = (user_id: string) => put<Ok>("/teams/mine/captain", { user_id });
export const kickMember = (userId: string) => del<Ok>(`/teams/mine/members/${userId}`);
export const memberDetail = (id: string) => get<MemberDetail>(`/users/${id}`);
export const teamActivity = (teamId: string) => get<ActivityEntry[]>(`/teams/${teamId}/activity`);
export const teamProgress = (teamId: string) => get<Progress>(`/teams/${teamId}/progress`);
export const compareTeam = (teamId: string) => get<Comparison>(`/teams/${teamId}/compare`);

export const scoreboard = () => get<ScoreSeries[]>("/scoreboard");
export const listPlayers = () => get<Player[]>("/scoreboard/players?limit=1000");

export const settings = () => get<PublicSettings>("/settings");
export const adminSettings = () => get<PublicSettings>("/admin/settings");
export const updateSettings = (body: Partial<PublicSettings>) => put<PublicSettings>("/admin/settings", body);

export const listChallenges = (query = "") => get<Challenge[]>(`/challenges${query}`);
export const recentSolves = () => get<SolveEvent[]>("/challenges/recent-solves");
export const challengeSolves = (id: string) => get<Solve[]>(`/challenges/${id}/solves`);
export const challengeFiles = (challengeId: string) => get<ChallengeFile[]>(`/challenges/${challengeId}/files`);
export const submitFlag = (flag: string, challenge_id?: string) =>
  post<SubmitResult>("/challenges/submit", { flag, challenge_id });

export async function downloadFile(challengeId: string, file: ChallengeFile, admin = false) {
  const response = await authed("GET", `${admin ? "/admin" : ""}/challenges/${challengeId}/files/${file.id}`);
  const url = URL.createObjectURL(await response.blob());
  const link = Object.assign(document.createElement("a"), { href: url, download: file.filename });
  link.click();
  URL.revokeObjectURL(url);
}

export const adminTeams = (query = "") => get<AdminTeam[]>(`/admin/teams?limit=100${query && `&${query}`}`);
export const updateAdminTeam = (id: string, body: { name?: string; banned?: boolean; hidden?: boolean }) =>
  patch<Ok>(`/admin/teams/${id}`, body);
export const deleteAdminTeam = (id: string) => del<Ok>(`/admin/teams/${id}`);
export const adminChallenges = (query = "") => get<AdminChallenge[]>(`/admin/challenges${query}`);
export const adminChallengeFiles = (challengeId: string) =>
  get<ChallengeFile[]>(`/admin/challenges/${challengeId}/files`);

export const listInstances = () => get<Instance[]>("/admin/instances");
export const createInstance = (challenge_id: string) => post<Instance>("/instances", { challenge_id });
export const stopInstance = (id: string) => del<void>(`/instances/${id}`);

function parseEvent(block: string) {
  let event = "message";
  let data = "";
  for (const line of block.split("\n")) {
    if (line.startsWith("event: ")) event = line.slice("event: ".length);
    else if (line.startsWith("data: ")) data += line.slice("data: ".length);
  }
  return { event, data };
}

export async function listen(onEvent: (event: string, data: unknown) => void, signal: AbortSignal) {
  while (!signal.aborted) {
    try {
      const response = await authed("GET", "/live", undefined, signal);
      const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const blocks = buffer.split("\n\n");
        buffer = blocks.pop()!;
        for (const block of blocks) {
          const { event, data } = parseEvent(block);
          if (!data) continue;
          try {
            onEvent(event, JSON.parse(data));
          } catch {}
        }
      }
    } catch {
      if (signal.aborted) return;
    }
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
}
