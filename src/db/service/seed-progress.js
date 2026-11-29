'use strict';

function seedProgress(report, label, total) {
  let completed = 0;
  let lastPercent = 0;
  report(`[seed] ${label}: 0% (0/${total} processed)`);
  return () => {
    completed += 1;
    const percent = Math.floor((completed * 10) / total) * 10;
    if (percent > lastPercent) {
      lastPercent = percent;
      report(`[seed] ${label}: ${percent}% (${completed}/${total} processed)`);
    }
  };
}

module.exports = { seedProgress };
