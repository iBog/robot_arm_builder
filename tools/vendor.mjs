#!/usr/bin/env node
/* Локальная копия three.js: node tools/vendor.mjs → vendor/three.js (коммитится в репозиторий).

   Страница открывается с file://, а ES-модули с диска Chrome не грузит, поэтому нужен
   классический скрипт: он кладёт в window THREE и OrbitControls, и страница работает без сети.
   Источник — закреплённая версия с jsDelivr:
     • build/three.min.js — UMD-сборка r160 (последняя, где она есть; при загрузке пишет в консоль
       предупреждение об устаревании — здесь оно вырезается);
     • examples/jsm/controls/OrbitControls.js — ES-модуль: import из 'three' превращается в
       деструктуризацию window.THREE, export — в window.OrbitControls.
   Обновление three.js: поменять VERSION, запустить, прогнать npm test. Для r161+ UMD-сборки
   нет — придётся собирать её из three.module.js (esbuild) или менять подход. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { root } from './bundle.mjs';

const VERSION = '0.160.0';
const BASE = `https://cdn.jsdelivr.net/npm/three@${VERSION}/`;
const FILES = { core: 'build/three.min.js', orbit: 'examples/jsm/controls/OrbitControls.js' };
const OUT = path.join(root, 'vendor', 'three.js');

async function get(rel) {
  const res = await fetch(BASE + rel);
  if (!res.ok) throw new Error(`${BASE + rel}: HTTP ${res.status}`);
  const text = (await res.text()).replace(/\r\n/g, '\n');
  return { rel, text, sha: crypto.createHash('sha256').update(text).digest('hex') };
}

const core = await get(FILES.core);
const orbit = await get(FILES.orbit);

/* UMD — выражение «console.warn('…deprecated…'), function(t,e){…}(this, …)»: предупреждение
   убираем, чтобы консоль страницы была чистой, а функцию делаем выражением через «!» */
const warn = /^console\.warn\('Scripts "build\/three\.js" and "build\/three\.min\.js" are deprecated[^\n]*'\),\n/;
const umd = /^function\(t,e\)\{"object"==typeof exports/m;
if (!warn.test(core.text) || !umd.test(core.text)) throw new Error('three.min.js: формат UMD-сборки сменился — проверь вручную');
const coreJs = core.text.replace(warn, '').replace(umd, m => '!' + m);

const imp = /^import \{([^}]*)\} from 'three';\n/m;
const exp = /^export \{ OrbitControls \};\s*$/m;
if (!imp.test(orbit.text) || !exp.test(orbit.text)) throw new Error('OrbitControls.js: не найдены import из three или export — формат сменился');
const names = imp.exec(orbit.text)[1].split(',').map(s => s.trim()).filter(Boolean);
const orbitJs = orbit.text
  .replace(imp, `const { ${names.join(', ')} } = THREE;\n`)
  .replace(exp, 'window.OrbitControls = OrbitControls;\n');

const out = `/* three.js r${VERSION.split('.')[1]} (MIT, Copyright 2010-2023 Three.js Authors) + OrbitControls — локальная копия
   для работы без сети. Сгенерировано tools/vendor.mjs, не править руками.
   ${BASE}${core.rel}  sha256 ${core.sha}
   ${BASE}${orbit.rel}  sha256 ${orbit.sha} */
${coreJs.trimEnd()}
;(function () {
'use strict';
${orbitJs.trimEnd()}
})();
`;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, out);
console.log(`${path.relative(root, OUT)}: ${(out.length / 1024).toFixed(0)} КБ, three r${VERSION.split(".")[1]}, OrbitControls (${names.length} импортов)`);
