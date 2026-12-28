import {Component, CUSTOM_ELEMENTS_SCHEMA, inject, signal} from '@angular/core';

import {Terminal} from '../src/index.js';

@Component({
    selector: 'demo-counter',
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
    template: `
        <term-text color="cyan">Count {{ count() }}</term-text>
        @if (count() === 0) {
            <term-text>Use up/down to count. Ctrl+C exits.</term-text>
        }
        @for (item of items(); track item) {
            <term-text>{{ item }}</term-text>
        }
    `,
})
export class Counter {
    public readonly count = signal(0);
    public readonly items = signal<string[]>([]);

    constructor() {
        inject(Terminal).onKey(({name}) => {
            if (name === 'up') {
                this.count.update((n) => n + 1);
            }

            if (name === 'down') {
                this.count.update((n) => n - 1);
            }
        });
    }
}
