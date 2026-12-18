// Run the pure TypeScript modules with Node's built-in test runner, without a new dependency.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const cache = new Map();
const root = path.resolve(__dirname, '../..');
function load(file) {
  file = path.resolve(root, file);
  // Server-rendered inspector tests exercise structure without bundling styles.
  if (file.endsWith(".module.css") && fs.existsSync(file)) return {};
  if (!path.extname(file)) file += fs.existsSync(file + '.ts') ? '.ts' : '.tsx';
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  vm.runInThisContext(`(function(exports, require){${code}\n})`, {filename:file})(exports, name => {
    if (name.startsWith('@/')) return load('src/' + name.slice(2));
    if (name.startsWith('.')) return load(path.resolve(path.dirname(file), name));
    return require(name);
  });
  return exports;
}
module.exports = load;
