export type User = {
  id: string;
  username: string;
  score: number;
  role: "user" | "maintainer" | "admin";
  rank: number;
  points_gap: number | null;
};

export type Player = {
  id: string;
  username: string;
  score: number;
  rank: number;
};

export type Member = {
  id: string;
  username: string;
  score: number;
  solves: number;
};

export type MemberDetail = {
  id: string;
  username: string;
  score: number;
  team_id: string | null;
  team: string | null;
  solves: {
    challenge_id: string;
    challenge: string;
    category: string;
    points: number;
    solved_at: string;
  }[];
};

export type Team = {
  id: string;
  name: string;
  captain_id: string | null;
  banned: boolean;
  hidden: boolean;
  member_count: number;
  score: number;
  rank: number;
};

export type AdminTeam = Team & {
  invite_code?: string;
};

export type Stats = {
  solved: number;
  total: number;
};

export type MyTeam = Team & {
  is_captain: boolean;
  open_slots: number | null;
  points_gap: number | null;
  members: Member[];
  invite_code?: string;
};

export type ActivityEntry = {
  challenge_id: string;
  username: string;
  challenge: string;
  category: string;
  points: number;
  solved_at: string;
};

export type Progress = {
  total: number;
  solved: number;
  categories: { category: string; total: number; solved: number }[];
};

export type Comparison = {
  categories: { category: string; total: number; them: number; us: number }[];
  missing: { id: string; title: string; category: string; points: number }[];
};

export type Challenge = {
  id: string;
  title: string;
  description?: string | null;
  author?: string | null;
  points: number;
  category: string;
  difficulty: string;
  solves: number;
  connection_info?: string | null;
  docker_image?: string | null;
  docker_port: number;
  files: string[] | null;
  is_visible: boolean;
};

export type AdminChallenge = Challenge & {
  updated_at: string;
};

export type ChallengeFile = {
  id: string;
  filename: string;
};

export type Solve = {
  uid: string;
  username: string;
  team_id: string | null;
  team: string | null;
  solved_at: string;
};

export type SubmitResult = {
  correct: boolean;
  points: number;
};

export type ScoreSeries = {
  team_id: string;
  team_name: string;
  points: { at: string; score: number }[];
};

export type PublicSettings = {
  ctf_name: string;
  ctf_start: string | null;
  ctf_end: string | null;
  registration: boolean;
  max_team_size: number;
  rules: string;
  theme: ThemeId;
};

export type ThemeId = "betauia" | "openctf";

export type SolveEvent = {
  challenge_id: string;
  challenge: string;
  category: string;
  points: number;
  user_id: string;
  username: string;
  team_id: string | null;
  team: string | null;
  solved_at: string;
};

export type Instance = {
  id: string;
  name: string;
  image: string;
  status: string;
  provider: string;
  created_at: string;
  host_ip: string | null;
  host_port: string | null;
};
