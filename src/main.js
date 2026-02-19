import "./style.css";

const BOARD_SIDE = 6;
const BOARD_PATH = buildPerimeterPath(BOARD_SIDE);
const BOARD_SIZE = BOARD_PATH.length;
const TARGET_LAPS = 5;
const DICE_SYMBOLS = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

const PLAYER_TEMPLATES = [
  { name: "Игрок 1", color: "#2563eb", marker: "1" },
  { name: "Игрок 2", color: "#ef4444", marker: "2" },
];

const app = document.querySelector("#app");

const state = createInitialState();

function createInitialState() {
  return {
    board: createBoard(),
    players: PLAYER_TEMPLATES.map((player) => ({
      ...player,
      position: 0,
      score: 0,
      laps: 0,
    })),
    currentPlayer: 0,
    dice: [1, 1],
    message: "Новая партия началась. Ходит Игрок 1.",
    gameOver: false,
  };
}

function buildPerimeterPath(side) {
  const path = [];

  for (let col = 1; col <= side; col += 1) {
    path.push({ row: 1, col });
  }
  for (let row = 2; row <= side; row += 1) {
    path.push({ row, col: side });
  }
  for (let col = side - 1; col >= 1; col -= 1) {
    path.push({ row: side, col });
  }
  for (let row = side - 1; row >= 2; row -= 1) {
    path.push({ row, col: 1 });
  }

  return path;
}

function createBoard() {
  return Array.from({ length: BOARD_SIZE }, (_, index) => ({
    index,
    points: randomInt(1, 100),
  }));
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function startNewGame() {
  Object.assign(state, createInitialState());
  render();
}

function handleRoll() {
  if (state.gameOver) {
    return;
  }

  const player = state.players[state.currentPlayer];
  const dieOne = randomInt(1, 6);
  const dieTwo = randomInt(1, 6);
  const stepCount = dieOne + dieTwo;
  const nextAbsolutePosition = player.position + stepCount;
  const earnedLaps = Math.floor(nextAbsolutePosition / BOARD_SIZE);

  state.dice = [dieOne, dieTwo];
  player.position = nextAbsolutePosition % BOARD_SIZE;
  player.laps += earnedLaps;

  const landedCell = state.board[player.position];
  const earnedPoints = landedCell.points;

  player.score += earnedPoints;
  landedCell.points = 0;

  const lapMessage =
    earnedLaps > 0 ? ` и завершает ${earnedLaps} круг(а)` : "";
  const turnSummary = `${player.name} бросает ${dieOne} и ${dieTwo} (всего ${stepCount}), попадает на клетку ${player.position}, получает ${earnedPoints} очков${lapMessage}.`;

  if (isMatchFinished()) {
    state.gameOver = true;
    state.message = `${turnSummary} ${buildWinnerMessage()}`;
    render();
    return;
  }

  state.currentPlayer = (state.currentPlayer + 1) % state.players.length;
  state.message = `${turnSummary} Теперь ходит ${state.players[state.currentPlayer].name}.`;
  render();
}

function isMatchFinished() {
  return state.players.every((player) => player.laps >= TARGET_LAPS);
}

function buildWinnerMessage() {
  const [firstPlayer, secondPlayer] = state.players;

  if (firstPlayer.score === secondPlayer.score) {
    return `Партия после ${TARGET_LAPS} кругов завершилась ничьей: ${firstPlayer.score}:${secondPlayer.score}.`;
  }

  const winner =
    firstPlayer.score > secondPlayer.score ? firstPlayer : secondPlayer;
  return `Партия после ${TARGET_LAPS} кругов завершена. Победил ${winner.name} с результатом ${winner.score} очков.`;
}

function render() {
  const playersMarkup = state.players
    .map((player, index) => {
      const isCurrent = !state.gameOver && state.currentPlayer === index;
      return `
        <article class="player-card ${isCurrent ? "is-current" : ""}">
          <header>
            <span class="player-token" style="--token-color: ${player.color};">${player.marker}</span>
            <h2>${player.name}</h2>
          </header>
          <dl>
            <div>
              <dt>Очки</dt>
              <dd>${player.score}</dd>
            </div>
            <div>
              <dt>Позиция</dt>
              <dd>${player.position}</dd>
            </div>
            <div>
              <dt>Круги</dt>
              <dd>${player.laps} / ${TARGET_LAPS}</dd>
            </div>
          </dl>
        </article>
      `;
    })
    .join("");

  const cellsMarkup = state.board
    .map((cell, index) => {
      const pathPosition = BOARD_PATH[index];
      const playersOnCell = state.players.filter(
        (player) => player.position === index,
      );
      const playersMarkup = playersOnCell
        .map(
          (player) =>
            `<span class="cell-player" style="--token-color: ${player.color};">${player.marker}</span>`,
        )
        .join("");

      return `
        <div class="board-cell ${
          index === 0 ? "start-cell" : ""
        }" style="grid-row: ${pathPosition.row}; grid-column: ${pathPosition.col};">
          <span class="cell-index">#${index}</span>
          <span class="cell-points">${cell.points}</span>
          <div class="cell-players">${playersMarkup}</div>
        </div>
      `;
    })
    .join("");

  app.innerHTML = `
    <main class="layout">
      <section class="board-wrap">
        <div class="board">
          ${cellsMarkup}
          <div class="board-center">
            <p class="label">Кости</p>
            <p class="dice-value">${DICE_SYMBOLS[state.dice[0] - 1]} + ${
              DICE_SYMBOLS[state.dice[1] - 1]
            }</p>
            <p class="dice-numbers">${state.dice[0]} и ${state.dice[1]}</p>
            <button id="roll-btn" class="btn btn-primary" ${
              state.gameOver ? "disabled" : ""
            }>
              Бросить кубики
            </button>
            <button id="new-game-btn" class="btn">Новая игра</button>
          </div>
        </div>
      </section>
      <aside class="sidebar">
        <h1>Гонка за очками</h1>
        <p class="game-description">
          Клетки получают случайные очки от 1 до 100. Игрок забирает очки клетки,
          на которую пришёл. Партия заканчивается после ${TARGET_LAPS} кругов у
          каждого игрока.
        </p>
        <div class="players-list">${playersMarkup}</div>
        <p class="message">${state.message}</p>
      </aside>
    </main>
  `;

  document.querySelector("#roll-btn")?.addEventListener("click", handleRoll);
  document
    .querySelector("#new-game-btn")
    ?.addEventListener("click", startNewGame);
}

render();
