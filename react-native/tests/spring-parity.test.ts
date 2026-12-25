import { withSpring } from 'react-native-reanimated';
import fixtures from '../../tokens/spring-fixtures.json';
import { springs } from '../src/tokens';

// 60 frames a second, so three frames land on each sample.
const FRAME_MS = 1000 / 60;
const framesPerSample = Math.round((fixtures.stepSeconds * 1000) / FRAME_MS);

// Runs Reanimated's own spring from 0 to 1 and returns its position at each sample.
function sample(config: (typeof springs)[keyof typeof springs], count: number): number[] {
  const animation = withSpring(1, config) as any;
  animation.onStart(animation, 0, 0, undefined);
  const positions = [0];
  let finished = false;
  for (let frame = 1; positions.length < count; frame++) {
    if (!finished) finished = animation.onFrame(animation, frame * FRAME_MS);
    if (frame % framesPerSample === 0) positions.push(animation.current);
  }
  return positions;
}

test('every spring has a parity check', () => {
  expect(Object.keys(springs).sort()).toEqual(Object.keys(fixtures.springs).sort());
});

test.each(Object.keys(springs) as (keyof typeof springs)[])('%s matches the shared curve', (name) => {
  const expected = fixtures.springs[name].positions;
  const actual = sample(springs[name], expected.length);
  const drift = Math.max(...expected.map((position, i) => Math.abs(actual[i] - position)));
  expect(drift).toBeLessThanOrEqual(fixtures.tolerance);
});
