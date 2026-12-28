import {Renderer2, type RendererFactory2} from '@angular/core';
import width from 'string-width';

const segments = new Intl.Segmenter();
const colors = new Map([
    ['cyan', 36],
    ['green', 32],
    ['red', 31],
    ['yellow', 33],
]);

function wrap(text: string, columns: number): string {
    if (!Number.isFinite(columns) || columns < 1) {
        return text;
    }

    let result = '',
        size = 0;

    for (const {segment} of segments.segment(text)) {
        const cells = width(segment);

        if (segment === '\n') {
            size = 0;
        } else if (size + cells > columns && size) {
            result += '\n';
            size = 0;
        }

        result += segment;
        size += cells;
    }

    return result;
}

export class Node {
    public parent: Node | null = null;
    public children: Node[] = [];
    public props = new Map<string, unknown>();
    public value: string;

    constructor(
        public readonly name: string,
        value = '',
    ) {
        this.value = value;
    }

    public detach(): void {
        const list = this.parent?.children;

        if (list) {
            list.splice(list.indexOf(this), 1);
        }

        this.parent = null;
    }

    public print(columns = Infinity, color = false): string {
        // Strip terminal control characters from application text.
        // eslint-disable-next-line no-control-regex
        const body = `${this.value.replaceAll(/[\x00-\x09\x0B-\x1F\x7F-\x9F]/g, '')}${this.children.map((n) => n.print(columns, color)).join('')}`;

        if (this.name !== 'term-text') {
            return body;
        }

        const code = colors.get(String(this.props.get('color')));
        const line = wrap(body, columns);

        return color && code
            ? `${line
                  .split('\n')
                  .map((part) => `\x1B[${code}m${part}\x1B[0m`)
                  .join('\n')}
`
            : `${line}
`;
    }
}

class Renderer extends Renderer2 {
    public data = {};

    public destroy(): void {}

    public createElement(name: string): Node {
        return new Node(name);
    }

    public createText(value: string): Node {
        return new Node('#text', value);
    }

    public createComment(): Node {
        return new Node('#comment');
    }

    public appendChild(parent: Node, child: Node): void {
        this.insertBefore(parent, child, null);
    }

    public insertBefore(parent: Node, child: Node, before: Node | null): void {
        if (child === before) {
            return;
        }

        child.detach();
        child.parent = parent;
        const index = before ? parent.children.indexOf(before) : -1;

        parent.children.splice(index < 0 ? parent.children.length : index, 0, child);
    }

    public removeChild(_parent: Node | null, child: Node): void {
        child.detach();
    }

    public selectRootElement(node: Node): Node {
        return node;
    }

    public parentNode(node: Node): Node | null {
        return node.parent;
    }

    public nextSibling(node: Node): Node | null {
        const list = node.parent?.children;

        return list?.[list.indexOf(node) + 1] ?? null;
    }

    public setAttribute(node: Node, key: string, value: string): void {
        node.props.set(key, value);
    }

    public removeAttribute(node: Node, key: string): void {
        node.props.delete(key);
    }

    public setProperty(node: Node, key: string, value: unknown): void {
        node.props.set(key, value);
    }

    public setValue(node: Node, value: string): void {
        if (node.name === '#text') {
            node.value = value;
        }
    }

    public addClass(): void {}

    public removeClass(): void {}

    public setStyle(): void {}

    public removeStyle(): void {}

    public listen(): () => void {
        throw new Error('Unsupported event');
    }
}

export class Factory implements RendererFactory2 {
    private readonly renderer = new Renderer();

    public end?: () => void;
    public readonly root = new Node('root');

    public createRenderer(): Renderer2 {
        return this.renderer;
    }
}
