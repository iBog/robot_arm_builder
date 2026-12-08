'use strict';
/* ---- Пол: рука и инструмент об него останавливаются ---- */

/* самая нижняя точка деталей руки (AABB мешей, зоны не считаются) */
function armMinY() {
  let minY = Infinity;
  armRoot.updateWorldMatrix(true, true);
  armRoot.traverse(o => {
    if (o.userData.zone || o.userData.decorative) return;
    for (let p = o.parent; p && p !== armRoot; p = p.parent) if (p.userData.zone) return;
    const g = o.geometry;
    if (!o.isMesh || !g) return;
    if (!g.boundingBox) g.computeBoundingBox();
    _tmpBox.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    minY = Math.min(minY, _tmpBox.min.y);
  });
  return minY;
}

/* Применяет параметр компонента; значение принимается, только пока рука не уходит
   под пол — иначе бинарным поиском берётся крайнее допустимое. Возвращает принятое.
   Если рука уже под полом (добавили звено к опущенной руке), принимается всё, что не
   глубже текущего, — иначе слайдер залип бы и не дал её поднять. Пробы build-параметров
   пересобирают руку без побочных действий (BOM, URDF, двойник, ikRetry), полная сборка — одна, в конце. */
function applyParamChecked(c, key, v) {
  const old = c[key] ?? v;
  const floor = Math.min(-0.005, armMinY() - 1e-4);
  let built = null; // значение, с которым рука собрана последней пробой
  const ok = x => { c[key] = x; if (!applyParam3D(c, key)) { buildArm(true); built = x; } return armMinY() >= floor; };
  let acc = v;
  if (!ok(v)) {
    let lo = old, hi = v;
    for (let k = 0; k < 8; k++) { const mid = (lo + hi) / 2; if (ok(mid)) lo = mid; else hi = mid; }
    acc = lo;
    c[key] = acc;
  }
  /* зависимые параметры (ext ≤ length) не должны остаться за новой границей */
  for (const q of TYPES[c.type].params) {
    if (q.maxOf === key && c[q.key] > paramMax(c, q)) { c[q.key] = paramMax(c, q); built = NaN; }
  }
  if (built === acc) armRebuilt(); // сцена уже собрана с принятым значением
  else if (built !== null || !applyParam3D(c, key)) buildArm();
  return acc;
}

/* то же плюс обновление JSON/URDF (для build-параметров их обновляет buildArm) */
function setParamChecked(c, key, v) {
  const acc = applyParamChecked(c, key, v);
  if (!TYPES[c.type].params.find(p => p.key === key)?.build) { updateJSONView(); updateURDFView(); }
  return acc;
}
