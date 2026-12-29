import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY_MS, WEEK_MS } from '../config/assets';
import type { QuotasMap } from '../types';
import {
  applyAutoResets,
  clampEnergy,
  computeAverageEnergy,
  computeCommandLevel,
  computeSystemStatus,
  countTodayHandovers,
  getDailyResetCountdown,
  getMuseWeeklyCountdown,
  getSpriteBackgroundPosition,
  isLowEnergy,
  isValidUrl,
  pickNextAgentAction,
  validateBackupPayload,
} from './rules';

function makeQuotas(now: number, overrides: Partial<QuotasMap> = {}): QuotasMap {
  return {
    muse1: { percent: 80, lastResetTimestamp: now },
    chatgpt: { percent: 60, lastResetTimestamp: now },
    muse2: { percent: 70, lastResetTimestamp: now },
    gemini: { percent: 50, lastResetTimestamp: now },
    muse3: { percent: 90, lastResetTimestamp: now },
    grok: { percent: 40, lastResetTimestamp: now },
    ...overrides,
  };
}

test('3x2 sprite grid maps every pose to exact CSS background-position', () => {
  assert.equal(getSpriteBackgroundPosition('idle'), '0% 0%');
  assert.equal(getSpriteBackgroundPosition('walking'), '50% 0%');
  assert.equal(getSpriteBackgroundPosition('working'), '100% 0%');
  assert.equal(getSpriteBackgroundPosition('resting'), '0% 100%');
  assert.equal(getSpriteBackgroundPosition('meeting'), '50% 100%');
  assert.equal(getSpriteBackgroundPosition('coffee'), '100% 100%');
});

test('clampEnergy constrains values between 0 and 100 integers', () => {
  assert.equal(clampEnergy(-15), 0);
  assert.equal(clampEnergy(125.4), 100);
  assert.equal(clampEnergy(42.6), 43);
  assert.equal(clampEnergy(Number.NaN), 0);
});

test('applyAutoResets only resets daily-auto agents after 24 hours, never Muse sisters', () => {
  const now = 1_767_000_000_000;
  const expired = now - DAY_MS - 5000;
  const fresh = now - DAY_MS + 60_000;
  const initial = makeQuotas(now, {
    muse1: { percent: 25, lastResetTimestamp: expired - WEEK_MS },
    chatgpt: { percent: 15, lastResetTimestamp: expired },
    gemini: { percent: 30, lastResetTimestamp: fresh },
    grok: { percent: 10, lastResetTimestamp: now - DAY_MS },
  });

  const result = applyAutoResets(initial, now);
  assert.deepEqual(result.resetIds, ['chatgpt', 'grok']);
  assert.equal(result.quotas.chatgpt.percent, 100);
  assert.equal(result.quotas.chatgpt.lastResetTimestamp, now);
  assert.equal(result.quotas.grok.percent, 100);
  assert.equal(result.quotas.gemini.percent, 30);
  assert.equal(result.quotas.muse1.percent, 25);
});

test('weekly and daily countdown formatters report expected Traditional Chinese labels', () => {
  const now = 1_767_000_000_000;
  const weekly = getMuseWeeklyCountdown(now - 2 * DAY_MS, now);
  assert.equal(weekly.daysLeft, 5);
  assert.equal(weekly.isDue, false);
  assert.equal(weekly.label, '剩餘 5 天重置');

  const weeklyDue = getMuseWeeklyCountdown(now - WEEK_MS - 1000, now);
  assert.equal(weeklyDue.isDue, true);

  const daily = getDailyResetCountdown(now - 10 * 60 * 60 * 1000, now);
  assert.equal(daily.hoursLeft, 14);
  assert.equal(daily.label, '14 小時後重置');
});

test('average energy and system status reflect pause and quota levels', () => {
  const now = 1_767_000_000_000;
  const avg = computeAverageEnergy(makeQuotas(now));
  assert.equal(avg, 65); // (80+60+70+50+90+40)/6 = 65

  assert.equal(computeSystemStatus(85, false).label, '順暢');
  assert.equal(computeSystemStatus(55, false).label, '忙碌');
  assert.equal(computeSystemStatus(20, false).label, '休息中');
  assert.equal(computeSystemStatus(95, true).label, '休息中');
});

test('low energy threshold (<20%) biases state machine toward resting/coffee', () => {
  assert.equal(isLowEnergy(19), true);
  assert.equal(isLowEnergy(20), false);

  let restOrCoffeeLow = 0;
  let restOrCoffeeHigh = 0;
  let seed = 12345;
  const seededRng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 400; i++) {
    const lowPick = pickNextAgentAction('muse1', 10, 'working', seededRng);
    if (lowPick.nextState === 'resting' || lowPick.nextState === 'coffee') {
      restOrCoffeeLow++;
    }
    const highPick = pickNextAgentAction('muse1', 90, 'working', seededRng);
    if (highPick.nextState === 'resting' || highPick.nextState === 'coffee') {
      restOrCoffeeHigh++;
    }
  }
  assert.ok(restOrCoffeeLow > restOrCoffeeHigh, `expected ${restOrCoffeeLow} > ${restOrCoffeeHigh}`);
});

test('countTodayHandovers counts only entries matching current local day', () => {
  const now = new Date(2026, 11, 29, 14, 30, 0).getTime();
  const earlierToday = new Date(2026, 11, 29, 9, 0, 0).getTime();
  const yesterday = new Date(2026, 11, 28, 23, 59, 0).getTime();

  const count = countTodayHandovers(
    [
      { id: '1', fromAgentId: 'muse1', toAgentId: 'gemini', note: 'a', timestamp: earlierToday },
      { id: '2', fromAgentId: 'chatgpt', toAgentId: 'grok', note: 'b', timestamp: now },
      { id: '3', fromAgentId: 'muse2', toAgentId: 'muse3', note: 'c', timestamp: yesterday },
    ],
    now
  );
  assert.equal(count, 2);
});

test('computeCommandLevel starts at Lv.3 and scales with activity', () => {
  const base = computeCommandLevel(0, 0);
  assert.equal(base.level, 3);
  const active = computeCommandLevel(10, 5);
  assert.ok(active.totalXp === 325 && active.level === 4);
});

test('URL and backup JSON validation guard against malformed payloads', () => {
  assert.equal(isValidUrl('https://chatgpt.com'), true);
  assert.equal(isValidUrl('javascript:alert(1)'), false);
  assert.equal(isValidUrl('not a url'), false);

  const now = 1_767_000_000_000;
  const validPayload = {
    version: 1,
    quotas: makeQuotas(now),
    urls: {
      muse1: 'https://example.com',
      chatgpt: 'https://chatgpt.com',
      muse2: 'https://example.com',
      gemini: 'https://gemini.google.com',
      muse3: 'https://example.com',
      grok: 'https://grok.com',
    },
    prompts: [],
    handovers: [],
    settings: {
      soundEnabled: true,
      speed: 1,
      isPaused: false,
      lastBackupAt: null,
      totalDaysActive: 1,
      firstVisitTimestamp: now,
    },
  };
  assert.equal(validateBackupPayload(validPayload), true);
  assert.equal(validateBackupPayload({ foo: 'bar' }), false);
});
