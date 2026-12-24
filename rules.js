const DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

export function initBoard() {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) board[r][c] = { color: "b", king: false };
        if (r > 4) board[r][c] = { color: "w", king: false };
      }
    }
  }
  return board;
}

export function copyBoard(board) {
  return board.map(row => row.map(cell => (cell ? { ...cell } : null)));
}

const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const isKingRow = (r, color) => (color === "w" && r === 0) || (color === "b" && r === 7);
export const cellName = (r, c) => "ABCDEFGH"[c] + (8 - r);

function simpleMoves(board, r, c) {
  const piece = board[r][c];
  const moves = [];
  if (piece.king) {
    for (const [dr, dc] of DIRS) {
      let nr = r + dr, nc = c + dc;
      while (inside(nr, nc) && !board[nr][nc]) {
        moves.push({ from: [r, c], to: [nr, nc], captures: [], promoted: false });
        nr += dr; nc += dc;
      }
    }
  } else {
    const dr = piece.color === "w" ? -1 : 1;
    for (const dc of [-1, 1]) {
      const nr = r + dr, nc = c + dc;
      if (inside(nr, nc) && !board[nr][nc]) {
        moves.push({ from: [r, c], to: [nr, nc], captures: [], promoted: isKingRow(nr, piece.color) });
      }
    }
  }
  return moves;
}

function captureMoves(board, r, c, seen = new Set(), asKing = null, origin = null) {
  const piece = board[r][c];
  if (!piece) return [];
  const king = asKing === null ? piece.king : asKing;
  const start = origin || [r, c];
  const res = [];

  if (king) {
    for (const [dr, dc] of DIRS) {
      let nr = r + dr, nc = c + dc;
      let enemy = null;
      while (inside(nr, nc)) {
        const cell = board[nr][nc];
        const key = `${nr},${nc}`;
        if (!cell) {
          if (enemy) {
            const next = copyBoard(board);
            next[enemy[0]][enemy[1]] = null;
            next[nr][nc] = { color: piece.color, king: true };
            next[r][c] = null;
            const nextSeen = new Set(seen);
            nextSeen.add(`${enemy[0]},${enemy[1]}`);
            const tail = captureMoves(next, nr, nc, nextSeen, true, start);
            if (tail.length) {
              for (const t of tail) {
                res.push({ from: start, to: t.to, captures: [enemy, ...t.captures], promoted: t.promoted || !piece.king });
              }
            } else {
              res.push({ from: start, to: [nr, nc], captures: [enemy], promoted: !piece.king });
            }
          }
        } else if (cell.color === piece.color || seen.has(key)) {
          break;
        } else {
          if (enemy) break;
          enemy = [nr, nc];
        }
        nr += dr; nc += dc;
      }
    }
  } else {
    for (const [dr, dc] of DIRS) {
      const er = r + dr, ec = c + dc;
      const lr = r + dr * 2, lc = c + dc * 2;
      if (!inside(lr, lc)) continue;
      const enemy = board[er][ec];
      const eKey = `${er},${ec}`;
      if (enemy && enemy.color !== piece.color && !seen.has(eKey) && !board[lr][lc]) {
        const promo = isKingRow(lr, piece.color);
        const next = copyBoard(board);
        next[er][ec] = null;
        next[lr][lc] = { color: piece.color, king: promo };
        next[r][c] = null;
        const nextSeen = new Set(seen);
        nextSeen.add(eKey);
        const tail = captureMoves(next, lr, lc, nextSeen, promo, start);
        if (tail.length) {
          for (const t of tail) {
            res.push({ from: start, to: t.to, captures: [[er, ec], ...t.captures], promoted: promo || t.promoted });
          }
        } else {
          res.push({ from: start, to: [lr, lc], captures: [[er, ec]], promoted: promo });
        }
      }
    }
  }
  return res;
}

export function getMoves(board, color) {
  const caps = [];
  const plain = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.color !== color) continue;
      const found = captureMoves(board, r, c);
      if (found.length) caps.push(...found);
      else plain.push(...simpleMoves(board, r, c));
    }
  }
  return caps.length ? caps : plain;
}

export function doMove(board, move) {
  const next = copyBoard(board);
  const p = next[move.from[0]][move.from[1]];
  next[move.from[0]][move.from[1]] = null;
  for (const [r, c] of move.captures) next[r][c] = null;
  next[move.to[0]][move.to[1]] = { color: p.color, king: p.king || move.promoted || isKingRow(move.to[0], p.color) };
  return next;
}

export function countBoard(board) {
  let w = 0, b = 0;
  for (const row of board) {
    for (const cell of row) {
      if (!cell) continue;
      if (cell.color === "w") w++;
      else b++;
    }
  }
  return { w, b };
}
