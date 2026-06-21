// Comprehensive stub for Node.js 'fs' module (not available in browser)
// All methods are no-ops — the 0G SDK code paths that use fs should never
// execute in the browser context (we use browser-compatible methods instead).
const noop = () => {};
const noopAsync = async () => {};
const noopReturn = (val) => val;

const fs = {
  // Synchronous methods
  readFileSync: noopReturn,
  writeFileSync: noop,
  appendFileSync: noop,
  existsSync: () => false,
  statSync: () => ({ size: 0, isFile: () => false, isDirectory: () => false }),
  mkdirSync: noop,
  rmdirSync: noop,
  unlinkSync: noop,
  openSync: () => 0,
  closeSync: noop,
  readdirSync: () => [],
  createReadStream: noopReturn,
  createWriteStream: noopReturn,
  // Constants
  constants: {},
  // Promises subpath
  promises: {
    readFile: noopAsync,
    writeFile: noopAsync,
    appendFile: noopAsync,
    mkdir: noopAsync,
    rmdir: noopAsync,
    unlink: noopAsync,
    stat: noopAsync,
    open: noopAsync,
    readdir: noopAsync,
  },
};

export default fs;
export { fs };
module.exports = fs;
module.exports.default = fs;
module.exports.promises = fs.promises;
