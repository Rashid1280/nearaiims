const DAILY_CAP = Number(process.env.AI_DAILY_CAP) || 100;

let day = todayKey();
let used = 0;

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

// returns true and counts one call if the cap allows it
function tryUseAiCall() {
  const today = todayKey();
  if (today !== day) {
    day = today;
    used = 0;
  }
  if (used >= DAILY_CAP) return false;
  used += 1;
  return true;
}

module.exports = { tryUseAiCall };
