import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {test, type TestContext} from 'node:test';

import {Counter} from '../examples/counter.js';
import {bootstrapTerminalApplication, type TerminalApplication} from '../src/index.js';

async function mount(t: TestContext): Promise<TerminalApplication<Counter>> {
    const app = await bootstrapTerminalApplication(Counter, {headless: true});

    t.after(app.destroy);

    return app;
}

test('AOT runs without DOM and updates conditional views on keypress', async (t) => {
    assert.equal(typeof document, 'undefined');
    const app = await mount(t);

    assert.match(app.text(), /Use up/);
    app.press({name: 'up'});
    await app.whenStable();
    assert.equal(app.text(), 'Count 1\n');
    app.press({name: 'down'});
    await app.whenStable();
    assert.match(app.text(), /Use up/);
});
test('keyed views can move and disappear', async (t) => {
    const app = await mount(t);

    app.instance.count.set(2);
    app.instance.items.set(['A', 'B', 'C']);
    await app.whenStable();
    assert.equal(app.text(), 'Count 2\nA\nB\nC\n');
    app.instance.items.set(['C', 'A']);
    await app.whenStable();
    assert.equal(app.text(), 'Count 2\nC\nA\n');
});
test('wraps wide graphemes and removes terminal controls', async (t) => {
    const app = await mount(t);

    app.instance.items.set(['界界X', '\x1B[2J']);
    await app.whenStable();
    assert.match(app.text(4), /界界\nX\n/);
    assert.ok(!app.text().includes('\x1B'));
});
test('destroy is idempotent and isolates applications', async (t) => {
    const a = await mount(t),
        b = await mount(t);

    a.destroy();
    a.press({name: 'up'});
    b.press({name: 'up'});
    await b.whenStable();
    assert.equal(a.instance.count(), 0);
    assert.equal(b.instance.count(), 1);
});
test('piped demo emits one plain frame and exits', () => {
    assert.equal(
        execFileSync(process.execPath, ['dist/examples/demo.js'], {
            encoding: 'utf8',
            timeout: 10000,
        }),
        'Count 0\nUse up/down to count. Ctrl+C exits.\n',
    );
});
