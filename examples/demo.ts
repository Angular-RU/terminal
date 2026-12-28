import {bootstrapTerminalApplication} from '../src/index.js';
import {Counter} from './counter.js';

const app = await bootstrapTerminalApplication(Counter);

if (!process.stdin.isTTY || !process.stdout.isTTY) {
    app.destroy();
}
