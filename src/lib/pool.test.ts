import { describe, it, expect } from 'vitest';
import { mapLimit } from './pool';

describe('mapLimit', () => {
  it('순서를 유지하며 결과를 반환한다', async () => {
    const out = await mapLimit([1, 2, 3, 4], 2, async (n) => n * 10);
    expect(out).toEqual([10, 20, 30, 40]);
  });

  it('동시 실행 수가 한도를 넘지 않는다', async () => {
    let active = 0, maxActive = 0;
    await mapLimit([1, 2, 3, 4, 5, 6], 2, async () => {
      active++; maxActive = Math.max(maxActive, active);
      await new Promise((r) => setTimeout(r, 5));
      active--;
    });
    expect(maxActive).toBeLessThanOrEqual(2);
  });
});
