function isNewerStableRelease(latest, installed) {
  const stable = /^v?(\d+)\.(\d+)\.(\d+)(?:\+[\w.-]+)?$/;
  const current = /^v?(\d+)\.(\d+)\.(\d+)(-[\w.-]+)?(?:\+[\w.-]+)?$/;
  const a = stable.exec(latest);
  const b = current.exec(installed);
  if (!a || !b) return false;
  for (let i = 1; i <= 3; i++) {
    if (+a[i] !== +b[i]) return +a[i] > +b[i];
  }
  return Boolean(b[4]);
}
