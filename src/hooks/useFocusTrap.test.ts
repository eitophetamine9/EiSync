import { describe, expect, it } from 'vitest';
import { getNextFocusIndex } from './useFocusTrap';
import { isEditableElement } from '@/lib/player/usePlaybackShortcuts';

describe('accessibility focus trap and shortcut input guards', () => {
  it('cycles focus indices forward and backward with wraparound', () => {
    expect(getNextFocusIndex(0, 3, false)).toBe(1);
    expect(getNextFocusIndex(2, 3, false)).toBe(0);
    expect(getNextFocusIndex(0, 3, true)).toBe(2);
    expect(getNextFocusIndex(-1, 3, false)).toBe(0);
    expect(getNextFocusIndex(-1, 3, true)).toBe(2);
    expect(getNextFocusIndex(0, 0, false)).toBe(-1);
  });

  it('guards editable inputs, contenteditable nodes, and ARIA textboxes', () => {
    expect(isEditableElement({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true);
    expect(isEditableElement({ tagName: 'textarea' } as unknown as EventTarget)).toBe(true);
    expect(isEditableElement({ tagName: 'SELECT' } as unknown as EventTarget)).toBe(true);
    expect(isEditableElement({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)).toBe(true);
    expect(
      isEditableElement({
        tagName: 'DIV',
        getAttribute: (name: string) => (name === 'role' ? 'combobox' : null),
      } as unknown as EventTarget),
    ).toBe(true);
    expect(isEditableElement({ tagName: 'BUTTON' } as unknown as EventTarget)).toBe(false);
    expect(isEditableElement(null)).toBe(false);
  });
});
