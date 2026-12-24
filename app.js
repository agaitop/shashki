
import { initBoard, copyBoard, getMoves, doMove, countBoard, cellName } from "./rules.js";
import { pickBotMove, DIFFS } from "./ai.js";
import { loadSave, saveData, getLevel } from "./storage.js";
import { beepMove, beepCapture } from "./audio.js";

let save = loadSave();
let board = initBoard();
let turn = "w";
let moves = [];
let selected = null;
let lastMove = null;
let hint = null;
let locked = false;
let finished = false;
let history = [];
let hiddenPiece = null;

const grid = document.getElementById("boardGrid");
const animLayer = document.getElementById("animLayer");
const floatLayer = document.getElementById("floatLayer");
const logEl = document.getElementById("moveLog");

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function popXp(pos, text) {
  const el = document.createElement("div");
  el.className = "xp-pop";
  el.textContent = text;
  el.style.left = `${(pos[1] + 0.5) * 12.5}%`;
  el.style.top = `${(pos[0] + 0.5) * 12.5}%`;
  floatLayer.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

function renderUi() {
  const lvl = getLevel(save.xp);

  document.getElementById("rankLabel").textContent =
    `Ур. ${lvl.lvl} · ${lvl.rank}`;

  document.getElementById("xpLabel").textContent =
    `${lvl.rest} / ${lvl.need} XP`;

  document.getElementById("xpFill").style.width =
    `${Math.round((lvl.rest / lvl.need) * 100)}%`;

  document.getElementById("winsVal").textContent = save.wins;
  document.getElementById("lossesVal").textContent = save.losses;
  document.getElementById("streakVal").textContent = save.streak;
  document.getElementById("comboVal").textContent = `x${save.bestCombo}`;

  document.getElementById("soundBtn").textContent =
    save.sound ? "Звук: вкл" : "Звук: выкл";

  document.querySelectorAll(".diff-btn").forEach(b =>
    b.classList.toggle("active", b.dataset.diff === save.diff)
  );

  document.getElementById("diffNote").textContent =
    DIFFS[save.diff].note;

  document.getElementById("sideWhiteBtn").classList.toggle(
    "active", save.side === "w"
  );

  document.getElementById("sideBlackBtn").classList.toggle(
    "active", save.side === "b"
  );

  document.getElementById("undoBtn").disabled =
    !history.length || locked || finished;
}

function renderBoard() {
  grid.innerHTML = "";

  const cnt = countBoard(board);

  document.getElementById("whiteCount").textContent = cnt.w;
  document.getElementById("blackCount").textContent = cnt.b;

  if (finished) {
    document.getElementById("statusText").textContent = "Партия окончена";
  } else if (locked) {
    document.getElementById("statusText").textContent = "Ход бота...";
  } else {
    document.getElementById("statusText").textContent =
      turn === "w" ? "Ход белых" : "Ход чёрных";
  }

  const targets = selected
    ? moves.filter(m =>
        m.from[0] === selected[0] &&
        m.from[1] === selected[1]
      )
    : [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = document.createElement("div");
      cell.className = "cell";

      if (
        lastMove &&
        (
          (lastMove.from[0] === r && lastMove.from[1] === c) ||
          (lastMove.to[0] === r && lastMove.to[1] === c)
        )
      ) {
        cell.classList.add("last");
      }

      if (selected && selected[0] === r && selected[1] === c) {
        cell.classList.add("selected");
      }

      if (hint && hint.from[0] === r && hint.from[1] === c) {
        cell.classList.add("hint-from");
      }

      if (hint && hint.to[0] === r && hint.to[1] === c) {
        cell.classList.add("hint-to");
      }

      const m = targets.find(x =>
        x.to[0] === r && x.to[1] === c
      );

      if (m) {
        cell.classList.add(
          m.captures.length ? "capture" : "move"
        );
      }

      const p = board[r][c];
      const isHidden =
        hiddenPiece && hiddenPiece.r === r && hiddenPiece.c === c;

      if (p && !isHidden) {
        const div = document.createElement("div");
        div.className = "piece" + (p.king ? " king" : "");

        const img = document.createElement("img");

        // Правильные пути к изображениям шашек
        img.src = p.color === "w"
          ? "./piece-white.png"
          : "./piece-black.png";

        img.alt = p.color === "w" ? "Белая шашка" : "Чёрная шашка";
        img.draggable = false;

        div.appendChild(img);
        cell.appendChild(div);
      }

      cell.addEventListener("click", () => clickCell(r, c));
      grid.appendChild(cell);
    }
  }
}

async function animateMove(move, piece) {
  const path = [move.from];

  if (move.captures && move.captures.length > 1) {
    for (let i = 0; i < move.captures.length - 1; i++) {
      const prev = path[path.length - 1];
      const cap = move.captures[i];

      const stepR = Math.sign(cap[0] - prev[0]);
      const stepC = Math.sign(cap[1] - prev[1]);

      path.push([
        cap[0] + stepR,
        cap[1] + stepC
      ]);
    }
  }

  path.push(move.to);

  hiddenPiece = {
    r: move.from[0],
    c: move.from[1]
  };

  renderBoard();

  const el = document.createElement("div");
  el.className = "flying-piece";

  const div = document.createElement("div");
  div.className = "piece" + (piece.king ? " king" : "");

  const img = document.createElement("img");

  // Исправленный путь для анимированной шашки
  img.src = piece.color === "w"
    ? "./piece-white.png"
    : "./piece-black.png";

  img.alt = piece.color === "w" ? "Белая шашка" : "Чёрная шашка";
  img.draggable = false;

  div.appendChild(img);
  el.appendChild(div);

  const setPos = (r, c) => {
    el.style.transform = `translate(${c * 100}%, ${r * 100}%)`;
  };

  el.style.transition = "none";
  setPos(path[0][0], path[0][1]);

  animLayer.appendChild(el);
  el.getBoundingClientRect();

  for (let i = 1; i < path.length; i++) {
    el.style.transition = "transform 360ms ease-in-out";

    setPos(path[i][0], path[i][1]);
    await sleep(370);
  }

  el.remove();
  hiddenPiece = null;
}

function addLog(move, color, xp) {
  if (logEl.querySelector(".muted")) {
    logEl.innerHTML = "";
  }

  const row = document.createElement("div");
  row.className = "log-item";

  const sep = move.captures.length ? ":" : "-";

  row.innerHTML =
    `<span>${color === "w" ? "Б" : "Ч"}: ${cellName(...move.from)}${sep}${cellName(...move.to)}</span>` +
    `${xp ? `<span class="log-xp">+${xp} XP</span>` : ""}`;

  logEl.prepend(row);
}

function endGame(winner) {
  finished = true;

  const won = winner === save.side;

  if (won) {
    save.wins++;
    save.streak++;

    const xp = DIFFS[save.diff].winXp;

    save.xp += xp;
    saveData(save);

    document.getElementById("endTitle").textContent = "Победа";
    document.getElementById("endText").textContent =
      "Отличный результат.";

    document.getElementById("endXp").textContent = `+${xp} XP`;
  } else {
    save.losses++;
    save.streak = 0;

    saveData(save);

    document.getElementById("endTitle").textContent = "Поражение";
    document.getElementById("endText").textContent =
      "Попробуй другую тактику.";

    document.getElementById("endXp").textContent = "+0 XP";
  }

  renderUi();
  document.getElementById("endModal").classList.add("open");
}

async function applyTurn(move, isPlayer) {
  const movingPiece = {
    ...board[move.from[0]][move.from[1]]
  };

  const wasKing = movingPiece.king;
  const caps = move.captures.length;

  locked = true;
  selected = null;
  hint = null;

  renderUi();

  await animateMove(move, movingPiece);

  board = doMove(board, move);
  lastMove = move;

  let xp = 0;

  if (caps > 0) {
    beepCapture(save.sound, caps);

    if (isPlayer) {
      xp = caps * 15 + (caps > 1 ? caps * 10 : 0);

      if (caps > save.bestCombo) {
        save.bestCombo = caps;
      }

      save.xp += xp;
      saveData(save);

      popXp(
        move.to,
        caps > 1 ? `+${xp} XP · x${caps}` : `+${xp} XP`
      );
    }
  } else {
    beepMove(save.sound);

    if (isPlayer && move.promoted && !wasKing) {
      xp = 20;
      save.xp += xp;
      saveData(save);
      popXp(move.to, "+20 XP · дамка");
    }
  }

  addLog(move, turn, xp);

  turn = turn === "w" ? "b" : "w";
  moves = getMoves(board, turn);

  locked = false;

  renderUi();
  renderBoard();

  if (!moves.length) {
    endGame(turn === "w" ? "b" : "w");
    return;
  }

  if (turn !== save.side && !finished) {
    locked = true;

    renderUi();
    renderBoard();

    setTimeout(() => {
      const botMove = pickBotMove(board, turn, save.diff);

      locked = false;

      if (botMove) {
        applyTurn(botMove, false);
      }
    }, 320);
  }
}

function clickCell(r, c) {
  if (finished || locked || turn !== save.side) {
    return;
  }

  if (selected) {
    const move = moves.find(m =>
      m.from[0] === selected[0] &&
      m.from[1] === selected[1] &&
      m.to[0] === r &&
      m.to[1] === c
    );

    if (move) {
      history.push({
        board: copyBoard(board),
        turn,
        lastMove
      });

      applyTurn(move, true);
      return;
    }
  }

  const p = board[r][c];

  selected =
    p &&
    p.color === save.side &&
    moves.some(m => m.from[0] === r && m.from[1] === c)
      ? [r, c]
      : null;

  renderBoard();
}

function startGame() {
  board = initBoard();
  turn = "w";
  selected = null;
  lastMove = null;
  hint = null;
  hiddenPiece = null;
  locked = false;
  finished = false;
  history = [];

  moves = getMoves(board, turn);

  logEl.innerHTML = `<div class="muted">Партия начата</div>`;

  document.getElementById("endModal").classList.remove("open");

  renderUi();
  renderBoard();

  if (save.side === "b") {
    locked = true;
    renderBoard();

    setTimeout(() => {
      const botMove = pickBotMove(board, "w", save.diff);

      locked = false;

      if (botMove) {
        applyTurn(botMove, false);
      }
    }, 350);
  }
}

document.querySelectorAll(".diff-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    save.diff = btn.dataset.diff;
    saveData(save);
    renderUi();
  });
});

document.getElementById("sideWhiteBtn").onclick = () => {
  save.side = "w";
  saveData(save);
  startGame();
};

document.getElementById("sideBlackBtn").onclick = () => {
  save.side = "b";
  saveData(save);
  startGame();
};

document.getElementById("restartBtn").onclick = startGame;
document.getElementById("playAgainBtn").onclick = startGame;

document.getElementById("viewBoardBtn").onclick = () => {
  document.getElementById("endModal").classList.remove("open");
};

document.getElementById("soundBtn").onclick = () => {
  save.sound = !save.sound;
  saveData(save);
  renderUi();
};

document.getElementById("hintBtn").onclick = () => {
  if (finished || locked || turn !== save.side) {
    return;
  }

  hint = pickBotMove(board, save.side, "hard");
  renderBoard();
};

document.getElementById("undoBtn").onclick = () => {
  if (!history.length || locked || finished) {
    return;
  }

  const prev = history.pop();

  board = prev.board;
  turn = prev.turn;
  lastMove = prev.lastMove;
  selected = null;
  hint = null;

  moves = getMoves(board, turn);

  renderUi();
  renderBoard();
};

startGame();
