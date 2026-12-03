export function listRankClass(rank: number) {
  if (rank === 1) return "text-pts";
  if (rank <= 3) return "text-soft";
  return "text-faint";
}

export function podiumRankClass(rank: number) {
  if (rank === 1) return "text-pts";
  if (rank === 2) return "text-soft";
  if (rank === 3) return "text-warning";
  return "text-dim";
}
