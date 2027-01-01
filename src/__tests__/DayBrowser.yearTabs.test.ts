import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';

import DayBrowser from '../components/DayBrowser.vue';
import type { PathResponse } from '../generated/types';
import type { PathEntries } from '../composables/useMultiPathEntries';

const stubs = {
  IonSpinner: { template: '<span />' },
  EntryImage: { template: '<div />' },
  ImageLightbox: { template: '<div />' },
  RouterLink: { template: '<a><slot /></a>' },
};

function mountWith(days: string[], initialDate?: string) {
  return mount(DayBrowser, {
    props: {
      visiblePaths: [
        { path_id: 'p1', title: 'P', color: '#123456' } as PathResponse,
      ],
      pathEntries: [
        {
          pathId: 'p1',
          isListLoading: false,
          hasMore: false,
          remainingCount: 0,
          entries: days.map((day) => ({
            id: day,
            path_id: 'p1',
            day,
            content: `note ${day}`,
            inWindow: true,
          })),
        } as unknown as PathEntries,
      ],
      currentUserId: 'u1',
      ensureDayLoaded: () => {},
      initialDate,
    },
    global: { stubs },
  });
}

const years = (w: ReturnType<typeof mountWith>) =>
  w.findAll('.db-year-num').map((n) => n.text());

describe('DayBrowser year tabs', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 5, 15, 12));
  });
  afterEach(() => vi.useRealTimers());

  it('keeps every year available after jumping to an older one', async () => {
    const wrapper = mountWith(['2022-06-15', '2024-06-15', '2026-06-15']);
    await wrapper.findAll('.db-year-tab')[0]!.trigger('click');

    expect(wrapper.find('.db-year-tab--active').text()).toContain('2022');
    expect(years(wrapper)).toEqual(['2022', '2024', '2026']);
  });

  it('returns to today from an older year even when today has no entry', async () => {
    const wrapper = mountWith(['2022-06-15'], '2022-06-15');
    const current = wrapper.find('.db-year-tab--current');
    expect(current.text()).toContain('Today');

    await current.trigger('click');
    expect(wrapper.find('.db-date').text()).toContain('2026');
    expect(wrapper.find('.db-week-day--selected').text()).toContain('15');
  });

  it('offers the current year, not labelled Today, on other dates', () => {
    const wrapper = mountWith(['2022-03-01'], '2022-03-01');
    expect(years(wrapper)).toEqual(['2022', '2026']);
    expect(wrapper.text()).not.toContain('Today');
  });
});
