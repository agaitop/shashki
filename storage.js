const KEY = "checkers_student_save_v1";

const RANKS = [
  [1, "Новичок"],
  [3, "Любитель"],
  [6, "Игрок"],
  [10, "Кандидат"],
  [15, "Мастер"]
];

export function getLevel(xp) {
  let lvl = 1;
  let need = 100;
  let rest = xp;
  while (rest >= need) {
    rest -= need;
    lvl++;
    need += 50;
  }
  let rank = "Новичок";
  for (const [minLvl, title] of RANKS) {
    if (lvl >= minLvl) rank = title;
  }
  return { lvl, rest, need, rank };
}

export function loadSave() {
  const base = {
    xp: 0,
    wins: 0,
    losses: 0,
    streak: 0,
    bestCombo: 1,
    sound: true,
    diff: "easy",
    side: "w"
  };
  try {
    return { ...base, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return base;
  }
}

export function saveData(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}
