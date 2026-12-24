import { getMoves, doMove } from "./rules.js";

export const DIFFS = {
  easy: { depth: 1, jitter: 35, winXp: 50, note: "Базовый бот, подходит для разминки." },
  medium: { depth: 2, jitter: 15, winXp: 100, note: "Видит на пару ходов вперёд." },
  hard: { depth: 4, jitter: 4, winXp: 200, note: "Считает комбинации и борется за центр." },
  pro: { depth: 5, jitter: 0, winXp: 350, note: "Максимальная глубина просчёта." }
};

function evalBoard(board, aiColor) {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      let val = p.king ? 320 : 100;
      if (!p.king) {
        val += (p.color === "w" ? 7 - r : r) * 6;
        if (r >= 2 && r <= 5 && c >= 2 && c <= 5) val += 12;
      }
      score += p.color === aiColor ? val : -val;
    }
  }
  return score;
}

function search(board, depth, alpha, beta, turn, aiColor) {
  const moves = getMoves(board, turn);
  if (!moves.length) return turn === aiColor ? -90000 - depth : 90000 + depth;
  if (depth === 0) {
    const s = evalBoard(board, aiColor);
    return turn === aiColor ? s : -s;
  }

  moves.sort((a, b) => b.captures.length - a.captures.length);
  let best = -Infinity;
  const nextTurn = turn === "w" ? "b" : "w";

  for (const m of moves) {
    const val = -search(doMove(board, m), depth - 1, -beta, -alpha, nextTurn, aiColor);
    if (val > best) best = val;
    if (val > alpha) alpha = val;
    if (alpha >= beta) break;
  }
  return best;
}

export function pickBotMove(board, color, diff) {
  const cfg = DIFFS[diff] || DIFFS.easy;
  const moves = getMoves(board, color);
  if (!moves.length) return null;
  if (moves.length === 1) return moves[0];

  const opp = color === "w" ? "b" : "w";
  let bestMove = moves[0];
  let bestScore = -Infinity;

  for (const m of moves) {
    let score = -search(doMove(board, m), cfg.depth - 1, -Infinity, Infinity, opp, color);
    if (cfg.jitter) score += (Math.random() - 0.5) * cfg.jitter * 2;
    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }
  return bestMove;
}
