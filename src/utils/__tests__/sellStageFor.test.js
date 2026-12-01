const Module = require('module');
const path = require('path');
const babel = require('@babel/core');
// Load one app module with every import stubbed (RN / API / UI), so its pure routing logic runs in Node.
function loadPure(file) {
  const code = babel.transformFileSync(file, { presets: ['babel-preset-expo'], plugins: ['@babel/plugin-transform-modules-commonjs'], babelrc: false, configFile: false }).code;
  const m = new Module(file);
  m.filename = file;
  m.paths = Module._nodeModulePaths(path.dirname(file));
  const stub = new Proxy(function () {}, { get: (t, k) => (k === '__esModule' ? true : k === 'default' ? stub : stub), apply: () => stub });
  m.require = () => stub;
  m._compile(code, file);
  return m.exports;
}
const test = require('node:test');
const assert = require('node:assert');
const { sellStageFor } = loadPure(path.join(__dirname, '..', 'pickups.js'));

// Scenario N: doorstep steps only while the pickup is on the way; anything else → the pickup's details.
test('doorstep steps only while on the way', () => {
  assert.equal(sellStageFor({ status: 'PICKUP_ON_THE_WAY' }).route, 'SellVerifyOtp');
  assert.equal(sellStageFor({ status: 'PICKUP_ON_THE_WAY', otpVerifiedAt: 'x' }).route, 'SellCompare');
  assert.equal(sellStageFor({ status: 'PICKUP_ON_THE_WAY', otpVerifiedAt: 'x', inspectedAt: 'y', payment: {} }).route, 'SellPayment');
});
test('collected / handed over / cancelled / unknown never reopen a doorstep step', () => {
  for (const status of ['DEVICE_PICKED_UP', 'RECEIVED_AT_SHOP', 'CANCELLED', 'SOMETHING_NEW']) {
    assert.equal(sellStageFor({ status, otpVerifiedAt: 'x', inspectedAt: 'y' }).route, 'PickupDetails', status);
  }
});
