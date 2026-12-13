import { normaliserBaseUrl } from '@/services/api/client';

describe('normaliserBaseUrl', () => {
  it.each([
    ['http://192.168.1.96:8080', 'http://192.168.1.96:8080'],
    ['http://192.168.1.96:8080/', 'http://192.168.1.96:8080'],
    ['http://10.0.2.2:8080/api/v1', 'http://10.0.2.2:8080'],
    ['http://10.0.2.2:8080/api/v1/', 'http://10.0.2.2:8080'],
    ['  https://api.exemple.gn  ', 'https://api.exemple.gn'],
    ['', ''],
  ])('%p → %p', (brute, attendu) => {
    expect(normaliserBaseUrl(brute)).toBe(attendu);
  });
});
