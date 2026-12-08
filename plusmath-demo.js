/* Interactive PlusMath Web Demo — Exact Rules: use every digit ONCE (+ - * / ^ sqrt ! parentheses) */
(function () {
  const LEVELS = [
    { id: "lvl19", label: "Lvl 19", digits: [1, 4, 5], target: 125, hint: "Think powers: 5 to what exponent equals 125?" },
    { id: "lvl23", label: "Lvl 23", digits: [2, 5, 9], target: 75, hint: "Try combining a square root with a power." },
    { id: "lvl29", label: "Lvl 29", digits: [2, 4, 9], target: 120, hint: "120 is 5 factorial (5!). Can you build 5 first?" },
    { id: "boss",  label: "Boss",   digits: [1, 3, 4, 6], target: 24, hint: "Classic fraction trick: divide 6 by a fraction under 1." }
  ];

  const root = document.getElementById("plusmath-demo");
  if (!root) return;

  let levelIdx = 0;
  let hearts = 3;
  let tokens = []; // { type: 'digit'|'op', value: string, digitIndex?: number }

  const tabsEl = root.querySelector("[data-tabs]");
  const targetEl = root.querySelector("[data-target]");
  const heartsEl = root.querySelector("[data-hearts]");
  const exprEl = root.querySelector("[data-expr]");
  const liveEl = root.querySelector("[data-live]");
  const statusEl = root.querySelector("[data-status]");
  const digitsEl = root.querySelector("[data-digits]");
  const opsEl = root.querySelector("[data-ops]");
  const clearBtn = root.querySelector("[data-clear]");
  const backBtn = root.querySelector("[data-back]");
  const checkBtn = root.querySelector("[data-check]");
  const hintBtn = root.querySelector("[data-hint]");

  function fact(n) {
    if (!Number.isFinite(n) || n < 0 || Math.abs(n - Math.round(n)) > 1e-9 || n > 10) return NaN;
    let r = 1;
    for (let i = 2; i <= Math.round(n); i++) r *= i;
    return r;
  }

  // Safe recursive descent parser for PlusMath expressions
  function evaluateTokens(tokList) {
    if (!tokList.length) return null;
    const stream = tokList.map((t) => t.value);
    let pos = 0;

    function peek() { return stream[pos]; }
    function consume() { return stream[pos++]; }

    function parseExpr() {
      let left = parseTerm();
      while (peek() === "+" || peek() === "−") {
        const op = consume();
        const right = parseTerm();
        left = op === "+" ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parsePower();
      while (peek() === "×" || peek() === "÷") {
        const op = consume();
        const right = parsePower();
        left = op === "×" ? left * right : left / right;
      }
      return left;
    }

    function parsePower() {
      let base = parseUnary();
      if (peek() === "^") {
        consume();
        const exp = parsePower();
        return Math.pow(base, exp);
      }
      return base;
    }

    function parseUnary() {
      if (peek() === "√") {
        consume();
        const v = parseUnary();
        return v < 0 ? NaN : Math.sqrt(v);
      }
      return parsePostfix();
    }

    function parsePostfix() {
      let val = parsePrimary();
      while (peek() === "!") {
        consume();
        val = fact(val);
      }
      return val;
    }

    function parsePrimary() {
      const tok = peek();
      if (tok === "(") {
        consume();
        const v = parseExpr();
        if (consume() !== ")") return NaN;
        return v;
      }
      if (tok !== undefined && /^\d+$/.test(tok)) {
        consume();
        return Number(tok);
      }
      return NaN;
    }

    const res = parseExpr();
    if (pos !== stream.length || !Number.isFinite(res)) return NaN;
    return res;
  }

  function formatNumber(n) {
    if (n === null) return "";
    if (!Number.isFinite(n)) return "…";
    if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
    return Number(n.toFixed(4)).toString();
  }

  function setStatus(msg, tone) {
    statusEl.textContent = msg;
    statusEl.className = "status-banner" + (tone ? " " + tone : "");
  }

  function usedDigitIndices() {
    const set = new Set();
    tokens.forEach((t) => {
      if (t.type === "digit") set.add(t.digitIndex);
    });
    return set;
  }

  function render() {
    const lvl = LEVELS[levelIdx];
    targetEl.textContent = String(lvl.target);

    // Tabs
    tabsEl.innerHTML = "";
    LEVELS.forEach((item, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "level-tab" + (idx === levelIdx ? " is-active" : "");
      b.textContent = item.label;
      b.addEventListener("click", () => {
        levelIdx = idx;
        hearts = 3;
        tokens = [];
        setStatus("Use every digit once to hit " + item.target + ".", "");
        render();
      });
      tabsEl.appendChild(b);
    });

    // Hearts
    heartsEl.innerHTML = "";
    for (let i = 0; i < 3; i++) {
      const dot = document.createElement("span");
      dot.className = "heart-dot" + (i >= hearts ? " is-lost" : "");
      dot.setAttribute("aria-hidden", "true");
      heartsEl.appendChild(dot);
    }
    heartsEl.setAttribute("aria-label", hearts + " of 3 hearts remaining");

    // Expression & live preview
    exprEl.textContent = tokens.length ? tokens.map((t) => t.value).join(" ") : "Tap digits & operators";
    const val = evaluateTokens(tokens);
    liveEl.textContent = tokens.length ? "= " + formatNumber(val) : "";

    // Digit buttons
    const used = usedDigitIndices();
    digitsEl.innerHTML = "";
    lvl.digits.forEach((d, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "key-btn is-digit";
      btn.textContent = String(d);
      btn.disabled = used.has(idx) || hearts === 0;
      btn.addEventListener("click", () => {
        const prev = tokens[tokens.length - 1];
        if (prev && prev.type === "digit") return; // prevent concatenating digits
        tokens.push({ type: "digit", value: String(d), digitIndex: idx });
        render();
      });
      digitsEl.appendChild(btn);
    });

    // Disable ops if game over
    opsEl.querySelectorAll("button").forEach((b) => {
      b.disabled = hearts === 0;
    });
  }

  opsEl.querySelectorAll("button[data-op]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (hearts === 0) return;
      tokens.push({ type: "op", value: btn.getAttribute("data-op") });
      render();
    });
  });

  clearBtn.addEventListener("click", () => {
    tokens = [];
    if (hearts === 0) {
      hearts = 3;
      setStatus("Board reset. 3 hearts restored.", "");
    }
    render();
  });

  backBtn.addEventListener("click", () => {
    if (!tokens.length || hearts === 0) return;
    tokens.pop();
    render();
  });

  hintBtn.addEventListener("click", () => {
    setStatus("Hint: " + LEVELS[levelIdx].hint, "");
  });

  checkBtn.addEventListener("click", () => {
    const lvl = LEVELS[levelIdx];
    if (hearts === 0) {
      hearts = 3;
      tokens = [];
      setStatus("Fresh attempt — 3 hearts restored.", "");
      render();
      return;
    }
    const used = usedDigitIndices();
    if (used.size !== lvl.digits.length) {
      setStatus("Use all " + lvl.digits.length + " digits once before checking.", "is-err");
      return;
    }
    const res = evaluateTokens(tokens);
    if (Number.isFinite(res) && Math.abs(res - lvl.target) < 1e-9) {
      setStatus("Solved! " + tokens.map((t) => t.value).join(" ") + " = " + lvl.target + ". Try the next level or grab 100 levels in PlusMath.", "is-win");
    } else {
      hearts = Math.max(0, hearts - 1);
      const got = formatNumber(res);
      if (hearts === 0) {
        setStatus("0 hearts left (got " + got + "). Press Clear to retry — or test yourself in the Android app.", "is-err");
      } else {
        setStatus("Got " + got + ", target is " + lvl.target + ". " + hearts + " heart" + (hearts === 1 ? "" : "s") + " left.", "is-err");
      }
      render();
    }
  });

  setStatus("Use every digit once to hit 125.", "");
  render();
})();
