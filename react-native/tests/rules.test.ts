import cases from '../../tokens/rule-cases.json';
import { pullShownAs, resisted, roll, sheetStop, slot, waitFor } from '../src/rules';

// The same cases are run by the Swift package in RuleTests.swift.

test.each(cases.sheet)('sheet let go at $y, speed $speed', ({ y, speed, stops, travel, stop }) => {
  expect(sheetStop(y, speed, stops, travel)).toBe(stop);
});

test.each(cases.resist)('a pull of $pull past the edge', ({ pull, room, shown }) => {
  const actual = resisted(pull, room);
  expect(actual).toBeCloseTo(shown, 1);
  expect(pullShownAs(actual, room)).toBeCloseTo(pull, 2);
});

test.each(cases.slot)('a row dragged to $y', ({ y, step, count, slot: expected }) => {
  expect(slot(y, step, count)).toBe(expected);
});

test.each(cases.roll)('$from to $to, rising $isRising', ({ from, to, isRising, roll: expected }) => {
  expect(roll(from, to, isRising)).toBe(expected);
});

test.each(cases.wait)('item $index starts at $ms ms', ({ index, ms }) => {
  expect(waitFor(index)).toBe(ms);
});
