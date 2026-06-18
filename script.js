const DEFAULT_MAX_GUESSES = 10;
const STORAGE_KEY = "guessTheNumberStats";
const MAX_HISTORY_ENTRIES = 25;

const DEFAULT_STATS = {
  bestScore: null,
  gamesPlayed: 0,
  gamesWon: 0,
  totalAttempts: 0,
  gameHistory: [],
};

const TOO_LOW_MESSAGES = [
  "Whoa there, time traveler! That number hasn't been invented yet.",
  "Did you forget we're playing between {min} and {max}? That guess is in another dimension.",
  "Bold strategy: guessing numbers that don't exist in this game. Try again!",
  "Even my calculator said 'nice try' for that one. Pick something ≥ {min}.",
  "You're digging so deep you might hit the Earth's core. Go higher!",
];

const TOO_HIGH_MESSAGES = [
  "Easy, astronaut! We're not guessing the distance to the moon here.",
  "That number is so high it filed for altitude sickness. Stay between {min} and {max}!",
  "Impressive ambition, but the secret number is not hiding on Mount Everest.",
  "Whoa! Did you just guess your phone number? Come back down to Earth.",
  "That's outside the range — even my random number generator is blushing.",
];

const elements = {
  displayMin: document.getElementById("display-min"),
  displayMax: document.getElementById("display-max"),
  minInput: document.getElementById("min-input"),
  maxInput: document.getElementById("max-input"),
  maxAttemptsInput: document.getElementById("max-attempts-input"),
  newGameBtn: document.getElementById("new-game-btn"),
  guessInput: document.getElementById("guess-input"),
  guessBtn: document.getElementById("guess-btn"),
  feedback: document.getElementById("feedback"),
  attemptCount: document.getElementById("attempt-count"),
  historyList: document.getElementById("history-list"),
  progressFill: document.getElementById("progress-fill"),
  progressLabel: document.getElementById("progress-label"),
  progressBar: document.querySelector(".progress-bar"),
  avgGuess: document.getElementById("avg-guess"),
  bestScore: document.getElementById("best-score"),
  avgAttempts: document.getElementById("avg-attempts"),
  gamesPlayed: document.getElementById("games-played"),
  winRate: document.getElementById("win-rate"),
  gameHistoryList: document.getElementById("game-history-list"),
  gameHistoryEmpty: document.getElementById("game-history-empty"),
  clearHistoryBtn: document.getElementById("clear-history-btn"),
};

let secretNumber = 0;
let attempts = [];
let gameOver = false;
let maxGuesses = DEFAULT_MAX_GUESSES;

function pickRandomMessage(messages, min, max) {
  const message = messages[Math.floor(Math.random() * messages.length)];
  return message.replaceAll("{min}", min).replaceAll("{max}", max);
}

function getMaxAttempts() {
  return parseInt(elements.maxAttemptsInput.value, 10);
}

function validateMaxAttempts(maxAttempts) {
  if (Number.isNaN(maxAttempts) || maxAttempts < 1) {
    return "Please enter at least 1 attempt.";
  }
  if (maxAttempts > 50) {
    return "Maximum 50 attempts allowed — even legends have limits!";
  }
  return null;
}

function loadStats() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return { ...DEFAULT_STATS };

    const parsed = JSON.parse(saved);
    return {
      ...DEFAULT_STATS,
      ...parsed,
      totalAttempts:
        typeof parsed.totalAttempts === "number" ? parsed.totalAttempts : 0,
      gameHistory: Array.isArray(parsed.gameHistory) ? parsed.gameHistory : [],
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getAverageGuessValue(guessList) {
  if (guessList.length === 0) return null;
  const sum = guessList.reduce((total, value) => total + value, 0);
  return Math.round((sum / guessList.length) * 10) / 10;
}

function renderStats() {
  const stats = loadStats();
  elements.bestScore.textContent =
    stats.bestScore !== null ? stats.bestScore : "—";
  elements.avgAttempts.textContent =
    stats.gamesPlayed === 0 || stats.totalAttempts === 0
      ? "—"
      : (stats.totalAttempts / stats.gamesPlayed).toFixed(1);
  elements.gamesPlayed.textContent = stats.gamesPlayed;
  elements.winRate.textContent =
    stats.gamesPlayed === 0
      ? "0%"
      : `${Math.round((stats.gamesWon / stats.gamesPlayed) * 100)}%`;
}

function renderGameHistory() {
  const stats = loadStats();
  const history = stats.gameHistory;

  elements.gameHistoryList.innerHTML = "";
  elements.gameHistoryEmpty.hidden = history.length > 0;

  history.forEach((game) => {
    const item = document.createElement("li");
    item.className = `game-history-item ${game.won ? "won" : "lost"}`;

    const main = document.createElement("div");
    main.className = "game-history-main";

    const title = document.createElement("span");
    title.className = "game-history-title";
    title.textContent = game.won
      ? `Won in ${game.attempts} attempt${game.attempts === 1 ? "" : "s"}`
      : `Lost after ${game.attempts} attempt${game.attempts === 1 ? "" : "s"}`;

    const details = document.createElement("span");
    details.className = "game-history-details";
    details.textContent = `Range ${game.min}–${game.max} · Number was ${game.secretNumber} · Avg guess ${game.avgGuess}`;

    main.append(title, details);

    const meta = document.createElement("span");
    meta.className = "game-history-date";
    meta.textContent = formatDate(game.date);

    item.append(main, meta);
    elements.gameHistoryList.appendChild(item);
  });
}

function recordGame(won) {
  const { min, max } = getRange();
  const guessValues = attempts.map((entry) => entry.guess);
  const stats = loadStats();

  stats.gamesPlayed += 1;
  stats.totalAttempts += attempts.length;

  if (won) {
    stats.gamesWon += 1;
    if (stats.bestScore === null || attempts.length < stats.bestScore) {
      stats.bestScore = attempts.length;
    }
  }

  stats.gameHistory.unshift({
    date: new Date().toISOString(),
    min,
    max,
    maxAttempts: maxGuesses,
    secretNumber,
    attempts: attempts.length,
    avgGuess: getAverageGuessValue(guessValues),
    won,
    guesses: guessValues,
  });

  if (stats.gameHistory.length > MAX_HISTORY_ENTRIES) {
    stats.gameHistory = stats.gameHistory.slice(0, MAX_HISTORY_ENTRIES);
  }

  saveStats(stats);
  renderStats();
  renderGameHistory();
}

function clearGameHistory() {
  const stats = loadStats();
  stats.gameHistory = [];
  saveStats(stats);
  renderGameHistory();
}

function getRange() {
  const min = parseInt(elements.minInput.value, 10);
  const max = parseInt(elements.maxInput.value, 10);
  return { min, max };
}

function validateRange(min, max) {
  if (Number.isNaN(min) || Number.isNaN(max)) {
    return "Please enter valid numbers for min and max.";
  }
  if (min >= max) {
    return "Min must be less than max.";
  }
  return null;
}

function startNewGame() {
  const { min, max } = getRange();
  const rangeError = validateRange(min, max);
  const maxAttempts = getMaxAttempts();
  const attemptsError = validateMaxAttempts(maxAttempts);

  if (rangeError) {
    elements.feedback.textContent = rangeError;
    elements.feedback.className = "feedback lose";
    return;
  }

  if (attemptsError) {
    elements.feedback.textContent = attemptsError;
    elements.feedback.className = "feedback lose";
    return;
  }

  maxGuesses = maxAttempts;
  secretNumber = Math.floor(Math.random() * (max - min + 1)) + min;
  attempts = [];
  gameOver = false;

  elements.displayMin.textContent = min;
  elements.displayMax.textContent = max;
  elements.feedback.textContent = "";
  elements.feedback.className = "feedback";
  elements.guessInput.value = "";
  elements.guessInput.disabled = false;
  elements.guessBtn.disabled = false;
  elements.guessInput.focus();

  renderHistory();
  renderProgress();
}

function renderHistory() {
  const guessValues = attempts.map((entry) => entry.guess);
  const avgGuess = getAverageGuessValue(guessValues);

  elements.attemptCount.textContent = `${attempts.length} guess(es)`;
  elements.avgGuess.textContent =
    avgGuess === null ? "Avg guess: —" : `Avg guess: ${avgGuess}`;
  elements.historyList.innerHTML = "";

  attempts.forEach((entry, index) => {
    const item = document.createElement("li");
    item.className = "history-item";

    const label = document.createElement("span");
    label.className = "number";
    label.textContent = `#${index + 1}  ${entry.guess}`;

    const result = document.createElement("span");
    result.className = `result ${entry.type}`;
    result.textContent = entry.message;

    item.append(label, result);
    elements.historyList.appendChild(item);
  });
}

function renderProgress() {
  const used = attempts.length;
  const percent = (used / maxGuesses) * 100;

  elements.progressFill.style.width = `${percent}%`;
  elements.progressLabel.textContent = `${used}/${maxGuesses} max guesses`;
  elements.progressBar.setAttribute("aria-valuenow", used);
  elements.progressBar.setAttribute("aria-valuemax", maxGuesses);
}

function endGame(won) {
  gameOver = true;
  elements.guessInput.disabled = true;
  elements.guessBtn.disabled = true;

  if (won) {
    elements.feedback.textContent = `Correct! You guessed it in ${attempts.length} attempt${attempts.length === 1 ? "" : "s"}.`;
    elements.feedback.className = "feedback win";
  } else {
    elements.feedback.textContent = `Out of guesses! The number was ${secretNumber}. Click New Game to try again.`;
    elements.feedback.className = "feedback lose";
  }

  recordGame(won);
}

function submitGuess() {
  if (gameOver) return;

  const { min, max } = getRange();
  const guess = parseInt(elements.guessInput.value, 10);

  if (Number.isNaN(guess)) {
    elements.feedback.textContent = "Please enter a valid number.";
    elements.feedback.className = "feedback lose";
    return;
  }

  if (guess < min) {
    elements.feedback.textContent = pickRandomMessage(TOO_LOW_MESSAGES, min, max);
    elements.feedback.className = "feedback funny";
    return;
  }

  if (guess > max) {
    elements.feedback.textContent = pickRandomMessage(TOO_HIGH_MESSAGES, min, max);
    elements.feedback.className = "feedback funny";
    return;
  }

  let entry;

  if (guess === secretNumber) {
    entry = { guess, type: "correct", message: "✓ Correct!" };
    attempts.push(entry);
    renderHistory();
    renderProgress();
    endGame(true);
    return;
  }

  if (guess > secretNumber) {
    entry = { guess, type: "high", message: "↑ Too high" };
    elements.feedback.textContent = "Too high! Try a lower number.";
  } else {
    entry = { guess, type: "low", message: "↓ Too low" };
    elements.feedback.textContent = "Too low! Try a higher number.";
  }

  elements.feedback.className = "feedback";
  attempts.push(entry);
  renderHistory();
  renderProgress();
  elements.guessInput.value = "";
  elements.guessInput.focus();

  if (attempts.length >= maxGuesses) {
    endGame(false);
  }
}

elements.newGameBtn.addEventListener("click", startNewGame);
elements.guessBtn.addEventListener("click", submitGuess);
elements.clearHistoryBtn.addEventListener("click", clearGameHistory);
elements.guessInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") submitGuess();
});

function saveStats(stats) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
}

renderStats();
renderGameHistory();
startNewGame();
