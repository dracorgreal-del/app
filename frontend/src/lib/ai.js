// Offline rule-based smart suggestions for calculator input.
// - Auto-close parentheses
// - Detect common mistakes (double operators, unmatched parens)
// - Suggest completions for scientific tokens

const TOKENS = [
  "sin(", "cos(", "tan(", "asin(", "acos(", "atan(",
  "sinh(", "cosh(", "tanh(",
  "sqrt(", "cbrt(", "log(", "log10(", "log2(", "ln(",
  "exp(", "abs(", "ceil(", "floor(", "factorial(",
  "pi", "tau", "e",
];

export function suggest(expression) {
  if (!expression) return [];
  const last = expression.match(/[a-zA-Z]+$/);
  if (!last) return [];
  const word = last[0].toLowerCase();
  return TOKENS.filter((t) => t.toLowerCase().startsWith(word)).slice(0, 5);
}

export function detectIssues(expression) {
  if (!expression) return [];
  const issues = [];
  const opens = (expression.match(/\(/g) || []).length;
  const closes = (expression.match(/\)/g) || []).length;
  if (opens > closes) issues.push(`Missing ${opens - closes} closing bracket(s)`);
  if (closes > opens) issues.push(`Missing ${closes - opens} opening bracket(s)`);
  if (/[+\-*/^%]{2,}/.test(expression.replace(/\*\*/g, "^"))) {
    issues.push("Duplicate operators detected");
  }
  if (/[+\-*/^%]$/.test(expression)) {
    issues.push("Expression ends with an operator");
  }
  return issues;
}

export function autoCloseParens(expression) {
  const opens = (expression.match(/\(/g) || []).length;
  const closes = (expression.match(/\)/g) || []).length;
  return expression + ")".repeat(Math.max(0, opens - closes));
}
