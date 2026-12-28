import {emitKeypressEvents, type Key} from 'node:readline';

import {
    ApplicationRef,
    createComponent,
    type EnvironmentProviders,
    type Provider,
    type Type,
} from '@angular/core';

import {startPlatform} from './platform.js';
import {Factory} from './renderer.js';

export interface TerminalOptions {
    headless?: boolean;
    providers?: Array<EnvironmentProviders | Provider>;
}

export interface TerminalApplication<T> {
    instance: T;
    text(columns?: number): string;
    press(key: Key): void;
    destroy(): void;
    whenStable(): Promise<void>;
}

export class Terminal {
    private readonly handlers = new Set<(key: Key) => void>();

    public onKey(handler: (key: Key) => void): () => void {
        this.handlers.add(handler);

        return () => {
            this.handlers.delete(handler);
        };
    }

    public press(key: Key): void {
        for (const handler of this.handlers) {
            handler(key);
        }
    }
}

export async function bootstrapTerminalApplication<T>(
    component: Type<T>,
    options: TerminalOptions = {},
): Promise<TerminalApplication<T>> {
    const factory = new Factory();
    const terminal = new Terminal();
    const module = await startPlatform(factory, [
        ...(options.providers ?? []),
        {provide: Terminal, useValue: terminal},
    ]);

    const app = module.injector.get(ApplicationRef);
    const {stdin, stdout} = process;
    const interactive = !options.headless && stdin.isTTY && stdout.isTTY;
    const raw = stdin.isRaw;
    const paused = stdin.readableFlowing !== true;
    let active = false;
    let closed = false;
    let last = '';

    function draw(): void {
        const screen = factory.root.print(
            stdout.columns || 80,
            !('NO_COLOR' in process.env),
        );

        const frame = screen
            .trimEnd()
            .split('\n')
            .slice(-(stdout.rows || 24))
            .join('\n');

        if (frame !== last) {
            stdout.write(`[H[2J${frame}`);
            last = frame;
        }
    }

    function destroy(): void {
        if (closed) {
            return;
        }

        closed = true;
        factory.end = undefined;

        if (active) {
            stdin.off('keypress', keypress);
            stdout.off('resize', draw);
            process.off('exit', destroy);
            process.off('SIGINT', destroy);
            process.off('SIGTERM', destroy);
            stdin.setRawMode(raw);

            if (paused) {
                stdin.pause();
            }

            stdout.write('\x1B[?25h\x1B[?1049l');
        }

        module.destroy();
    }

    function keypress(_value: string, key: Key): void {
        if (key.ctrl && key.name === 'c') {
            destroy();
        } else {
            try {
                terminal.press(key);
            } catch (error) {
                destroy();
                throw error;
            }
        }
    }

    try {
        const ref = createComponent(component, {
            environmentInjector: app.injector,
            hostElement: factory.root as unknown as Element,
        });

        app.attachView(ref.hostView);
        app.tick();

        if (interactive) {
            emitKeypressEvents(stdin);
            stdin.setRawMode(true);
            active = true;
            process.once('exit', destroy);
            process.once('SIGINT', destroy);
            process.once('SIGTERM', destroy);
            stdin.on('keypress', keypress);
            stdin.resume();
            stdout.on('resize', draw);
            stdout.write('\x1B[?1049h\x1B[?25l');
            factory.end = draw;
            draw();
        } else if (!options.headless) {
            stdout.write(factory.root.print());
        }

        return {
            instance: ref.instance,
            text: (columns?: number) => factory.root.print(columns),
            press: (key: Key) => {
                if (!closed) {
                    terminal.press(key);
                }
            },
            destroy,
            whenStable: async () => app.whenStable(),
        };
    } catch (error) {
        destroy();
        throw error;
    }
}
