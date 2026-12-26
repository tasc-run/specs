// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRelay } from './relay.ts';
import vectors from './vectors.json' with { type: 'json' };

for (const { name, steps } of vectors.cases) {
  test(name, () => {
    const relay = createRelay();
    for (const step of steps) {
      for (let i = 0; i < (step.repeat ?? 1); i++) {
        const packets: Record<string, string> = {
          ...vectors.packets,
          numbered: i.toString(16).padStart(32, '0') + vectors.packets.device.slice(32),
        };
        const expand = (text: string) => text.replace(/\{(\w+)\}/g, (_, key: string) => {
          assert.ok(Object.hasOwn(packets, key), 'Unknown packet ' + key);
          return packets[key];
        });
        assert.equal(relay(expand(step.send), step.at), expand(step.expect), step.send);
      }
    }
  });
}

test('two independent boots forward unchanged bytes and suppress a replay', () => {
  const first = createRelay(), second = createRelay();
  first('enable R1', 0);
  second('enable R2', 0);
  for (const packet of [vectors.packets.device, vectors.packets.witness]) {
    const receive = 'receive 5 0 ' + packet;
    const hop = first(receive, 0).replace(/^forward /, 'receive ');
    assert.equal(second(hop, 0), 'forward 5 2 ' + packet);
    assert.equal(second(hop, 0), 'drop policy');
    assert.equal(createRelay()(receive, 0), 'drop policy');
  }
});

test('UART framing and clock are bounded', () => {
  const relay = createRelay();
  assert.equal(relay('status\r', 0), 'status off');
  assert.equal(relay('x'.repeat(287), 0), 'drop command');
  assert.equal(relay('x'.repeat(288), 0), 'drop format');
  assert.equal(relay('status\0', 0), 'drop format');
  assert.equal(relay('enable R1', 4), 'status R1');
  assert.equal(relay('receive 0 0 ' + vectors.packets.device.toUpperCase(), 4), 'drop format');
  for (const time of [3, 4.5, NaN, Infinity]) assert.throws(() => relay('status', time), RangeError);
});
