// The best time for racing alone, kept in this browser.
// The track grows with the window, so a bigger window means a longer lap and a slower time.
// That's why every window size keeps its own record, and so does every number of laps and
// every track shape: a new track starts a new record. So does every steering time (STEERING.time).
// Records from before step 37 were all driven with steering time 0, which keeps the old keys.
// Since step 41 the turbo (TURBO) makes laps faster, so its records end in ".turbo".
// On a roller coaster (step 49) the slopes change the speed too, so changing COASTER's speeds also
// starts a new record there.
import { ARENA, COASTER, RACE, STEERING, TRACKS } from './config';
import { currentTrack, isCoaster } from './track';

// A short code for the picked track, which changes whenever its points change.
function trackCode(): string {
  const { gravity, engine, drag, brakes, minSpeed, maxSpeed } = COASTER;
  const speeds = isCoaster() ? JSON.stringify([gravity, engine, drag, brakes, minSpeed, maxSpeed]) : '';
  let h = 0;
  for (const ch of JSON.stringify(TRACKS[currentTrack()].points) + speeds) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return (h >>> 0).toString(36);
}

// The prefix is the game's old name. Keep it: a new prefix would lose every saved record.
function key(): string {
  const steering = STEERING.time > 0 ? `.steer${STEERING.time}` : '';
  return `arena-starter.record.${ARENA.width}x${ARENA.height}.${RACE.laps}laps.${trackCode()}${steering}.turbo`;
}

// Reading storage can fail (private windows, blocked site data); then there's just no record.
const known = new Map<string, number | null>();

export function bestTime(): number | null {
  const k = key();
  if (!known.has(k)) {
    let best: number | null = null;
    try {
      const saved = localStorage.getItem(k);
      if (saved !== null && Number.isFinite(Number(saved))) best = Number(saved);
    } catch {
      best = null;
    }
    known.set(k, best);
  }
  return known.get(k) ?? null;
}

// Keeps the time if it beats the record. True if it did.
export function saveTime(time: number): boolean {
  const best = bestTime();
  if (best !== null && time >= best) return false;
  known.set(key(), time);
  try {
    localStorage.setItem(key(), String(time));
  } catch {
    // Can't save: the record still counts until the page is reloaded.
  }
  return true;
}
