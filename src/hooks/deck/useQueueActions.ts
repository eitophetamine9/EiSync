import type { PinnedQueueSlot, QueuedTrack } from '@/types/queue';

export function reconcilePinnedSlotsAfterReorder(
  pinnedSlots: PinnedQueueSlot[],
  fromIndex: number,
  toIndex: number,
  queueLength: number,
): PinnedQueueSlot[] {
  if (
    pinnedSlots.length === 0 ||
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= queueLength ||
    toIndex >= queueLength
  ) {
    return pinnedSlots;
  }

  return pinnedSlots
    .map((slot) => {
      if (slot.index === fromIndex) {
        return { ...slot, index: toIndex };
      }
      if (fromIndex < toIndex && slot.index > fromIndex && slot.index <= toIndex) {
        return { ...slot, index: slot.index - 1 };
      }
      if (fromIndex > toIndex && slot.index >= toIndex && slot.index < fromIndex) {
        return { ...slot, index: slot.index + 1 };
      }
      return slot;
    })
    .sort((a, b) => a.index - b.index);
}

export function reconcilePinnedSlotsAfterBulkRemove(
  pinnedSlots: PinnedQueueSlot[],
  removedIndices: ReadonlySet<number>,
): PinnedQueueSlot[] {
  if (pinnedSlots.length === 0 || removedIndices.size === 0) {
    return pinnedSlots;
  }
  const sortedRemoved = Array.from(removedIndices).sort((a, b) => a - b);
  return pinnedSlots
    .filter((slot) => !removedIndices.has(slot.index))
    .map((slot) => {
      let shift = 0;
      for (const removed of sortedRemoved) {
        if (removed < slot.index) {
          shift += 1;
        }
      }
      return { ...slot, index: slot.index - shift };
    });
}

export function computeQueueDiffIds(
  previousQueue: QueuedTrack[],
  nextQueue: QueuedTrack[],
): ReadonlySet<string> {
  const prevIndexById = new Map<string, number>();
  previousQueue.forEach((item, index) => {
    prevIndexById.set(item.track.id, index);
  });

  const changed = new Set<string>();
  nextQueue.forEach((item, index) => {
    const prevIndex = prevIndexById.get(item.track.id);
    if (prevIndex === undefined || prevIndex !== index) {
      changed.add(item.track.id);
    }
  });
  return changed;
}
