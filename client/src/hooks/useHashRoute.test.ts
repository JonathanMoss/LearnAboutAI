import { describe, expect, it } from 'vitest';
import { formatHashRoute, parseHashRoute } from './useHashRoute';

describe('useHashRoute pure helpers', () => {
  it('parses all supported routes and falls back cleanly on unknown or invalid hashes', () => {
    expect(parseHashRoute('')).toEqual({ view: 'profiles' });
    expect(parseHashRoute('#/')).toEqual({ view: 'profiles' });
    expect(parseHashRoute('#/tree')).toEqual({ view: 'tree' });
    expect(parseHashRoute('#/resources')).toEqual({ view: 'resources' });
    expect(parseHashRoute('#/family')).toEqual({ view: 'family' });
    expect(parseHashRoute('#/module/m1')).toEqual({
      view: 'module',
      moduleId: 'm1',
      pane: { type: 'default' },
    });
    expect(parseHashRoute('#/module/m1/lab')).toEqual({
      view: 'module',
      moduleId: 'm1',
      pane: { type: 'lab' },
    });
    expect(parseHashRoute('#/module/m1/quiz')).toEqual({
      view: 'module',
      moduleId: 'm1',
      pane: { type: 'quiz' },
    });
    expect(parseHashRoute('#/module/m1/section/m1-s2')).toEqual({
      view: 'module',
      moduleId: 'm1',
      pane: { type: 'section', sectionId: 'm1-s2' },
    });
    expect(parseHashRoute('#/module/unknown/lab')).toEqual({ view: 'profiles' });
    expect(parseHashRoute('#/garbage/path')).toEqual({ view: 'profiles' });
    expect(parseHashRoute('#/module/%E0%A4%A')).toEqual({ view: 'profiles' });
  });

  it('formats all routes back into canonical hashes', () => {
    expect(formatHashRoute({ view: 'profiles' })).toBe('#/');
    expect(formatHashRoute({ view: 'tree' })).toBe('#/tree');
    expect(formatHashRoute({ view: 'resources' })).toBe('#/resources');
    expect(formatHashRoute({ view: 'family' })).toBe('#/family');
    expect(formatHashRoute({ view: 'module', moduleId: 'm1', pane: { type: 'default' } })).toBe(
      '#/module/m1'
    );
    expect(formatHashRoute({ view: 'module', moduleId: 'm1', pane: { type: 'lab' } })).toBe(
      '#/module/m1/lab'
    );
    expect(formatHashRoute({ view: 'module', moduleId: 'm1', pane: { type: 'quiz' } })).toBe(
      '#/module/m1/quiz'
    );
    expect(
      formatHashRoute({
        view: 'module',
        moduleId: 'm1',
        pane: { type: 'section', sectionId: 'm1-s2' },
      })
    ).toBe('#/module/m1/section/m1-s2');
  });
});
