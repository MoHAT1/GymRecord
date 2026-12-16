// features/settings/01_spec.md, acceptance criterion 7.
import { formatVersion } from '@/lib/version';

describe('version label', () => {
  it('shows the version and the build number', () => {
    expect(formatVersion('1.0.0', 1)).toBe('1.0.0 (1)');
    expect(formatVersion('1.2.3', '45')).toBe('1.2.3 (45)');
  });

  it('shows just the version when there is no build number', () => {
    expect(formatVersion('1.0.0', undefined)).toBe('1.0.0');
  });
});
