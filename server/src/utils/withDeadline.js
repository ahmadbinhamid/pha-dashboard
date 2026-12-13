// utils/withDeadline.js
// Fails fast when Redis is unreachable instead of hanging the caller.

const DEFAULT_DEADLINE_MS = 4000;

function withDeadline(promise, message, ms = DEFAULT_DEADLINE_MS) {
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, deadline]).finally(() => clearTimeout(timer));
}

module.exports = { withDeadline };
