const assert = require('assert');
const WhatsAppBot = require('../whatsapp');

const { createClientOptions } = WhatsAppBot;

assert.equal(typeof createClientOptions, 'function', 'createClientOptions should be exported for config validation');

const options = createClientOptions();

assert.equal(options.webVersionCache.type, 'local', 'WhatsApp client should use the supported local web cache flow');
assert.ok(!('remotePath' in options.webVersionCache), 'WhatsApp client should not pin a stale remote web version HTML');
assert.equal(options.authTimeoutMs, 60000, 'WhatsApp client should allow enough time for auth selectors to settle');

console.log('whatsapp-config.test.js passed');
