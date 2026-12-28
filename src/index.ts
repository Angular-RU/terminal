import {
  ApplicationRef,
  createComponent,
  Type,
  Provider,
  EnvironmentProviders,
} from '@angular/core';
import { Factory } from './renderer.js';
import { startPlatform } from './platform.js';
import { emitKeypressEvents, Key } from 'node:readline';

export interface TerminalOptions {
  headless?: boolean;
  providers?: (Provider | EnvironmentProviders)[];
}

export class Terminal {
  private handlers = new Set<(key: Key) => void>();
  onKey(handler: (key: Key) => void) {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }
  press(key: Key) {
    for (const handler of this.handlers) handler(key);
  }
}

export async function bootstrapTerminalApplication<T>(
  component: Type<T>,
  options: TerminalOptions = {},
) {
  const factory = new Factory();
  const terminal = new Terminal();
  const module = await startPlatform(factory, [
    ...(options.providers ?? []),
    { provide: Terminal, useValue: terminal },
  ]);
  const app = module.injector.get(ApplicationRef);
  const { stdin, stdout } = process;
  const interactive = !options.headless && stdin.isTTY && stdout.isTTY;
  const raw = stdin.isRaw;
  const paused = stdin.readableFlowing !== true;
  let active = false;
  let closed = false;
  let last = '';
  function draw() {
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
      stdout.write('\x1b[H\x1b[2J' + frame);
      last = frame;
    }
  }
  function destroy() {
    if (closed) return;
    closed = true;
    factory.end = undefined;
    if (active) {
      stdin.off('keypress', keypress);
      stdout.off('resize', draw);
      process.off('exit', destroy);
      process.off('SIGINT', destroy);
      process.off('SIGTERM', destroy);
      stdin.setRawMode(Boolean(raw));
      if (paused) stdin.pause();
      stdout.write('\x1b[?25h\x1b[?1049l');
    }
    module.destroy();
  }
  function keypress(_value: string, key: Key) {
    if (key.ctrl && key.name === 'c') destroy();
    else
      try {
        terminal.press(key);
      } catch (error) {
        destroy();
        throw error;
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
      stdout.write('\x1b[?1049h\x1b[?25l');
      factory.end = draw;
      draw();
    } else if (!options.headless) stdout.write(factory.root.print());
    return {
      instance: ref.instance,
      text: (columns?: number) => factory.root.print(columns),
      press: (key: Key) => {
        if (!closed) terminal.press(key);
      },
      destroy,
      whenStable: () => app.whenStable(),
    };
  } catch (error) {
    destroy();
    throw error;
  }
}
