import { accents, buildTheme } from '../styles/theme';

describe('theme', () => {
  it('builds light and dark palettes with role accents', () => {
    const light = buildTheme('light', 'teacher');
    const dark = buildTheme('dark', 'teacher');
    expect(light.palette.mode).toBe('light');
    expect(dark.palette.mode).toBe('dark');
    expect(light.palette.primary.main).toBe(accents.teacher.light);
    expect(dark.palette.primary.main).toBe(accents.teacher.dark);
    expect(dark.palette.background.default).not.toBe(light.palette.background.default);
  });
});
