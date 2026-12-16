import type { StationComputedState, StationType } from "@/types/rentalin";

export function estimateWaitMinutes(
  stationType: StationType,
  states: StationComputedState[],
  positionInQueue: number
): number {
  const matching = states.filter((s) => s.station.type === stationType);
  if (matching.some((s) => s.status === "kosong")) {
    return 0;
  }

  const remainingList = matching
    .map((s) => s.remainingMs ?? 30 * 60 * 1000)
    .sort((a, b) => a - b);

  if (remainingList.length === 0) return 30;
  const slotIndex = Math.min(positionInQueue, remainingList.length - 1);
  return Math.max(1, Math.ceil(remainingList[slotIndex] / 60000));
}
