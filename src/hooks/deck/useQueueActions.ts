import type { PinnedQueueSlot, QueuedTrack } from '@/types/queue';

export function reconcilePinnedSlotsAfterReorder(
  pinnedSlots: PinnedQueueSlot[],
  fromIndex: number,
  toIndex: number,
  queueLength: number,
): PinnedQueueSlot[] {
  if (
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
      if (slot.slotIndex === fromIndex) {
        return { ...slot, slotIndex: toIndex };
      }
      if (fromIndex < toIndex && slot.slotIndex > fromIndex && slot.slotIndex <= toIndex) {
        return { ...slot, slotIndex: slot.slotIndex - 1 };
      }
      if (fromIndex > toIndex && slot.slotIndex >= toIndex && slot.slotIndex < fromIndex) {
        return { ...slot, slotIndex: slot.slotIndex + 1 };
      }
      return slot;
    })
    .sort((a, b) => a.slotIndex - b.slotIndex);
}

export function reconcilePinnedSlotsAfterBulkRemove(
  pinnedSlots: PinnedQueueSlot[],
  removedIndices: ReadonlySet<number>,
): PinnedQueueSlot[] {
  if (removedIndices.size === 0) {
    return pinnedSlots;
  }
  const sortedRemoved = Array.from(removedIndices).sort((a, b) => a - b);
  return pinnedSlots
    .filter((slot) => !removedIndices.has(slot.slotIndex))
    .map((slot) => {
      let shift = 0;
      for (const removed of sortedRemoved) {
        if (removed < slot.slotIndex) {
          shift += 1;
        }
      }
      return { ...slot, slotIndex: slot.slotIndex - shift };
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
