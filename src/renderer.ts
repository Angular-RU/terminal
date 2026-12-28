import { Renderer2, RendererFactory2 } from '@angular/core';
import width from 'string-width';
const segments = new Intl.Segmenter();
const colors = new Map([
  ['cyan', 36],
  ['red', 31],
  ['green', 32],
  ['yellow', 33],
]);
function wrap(text: string, columns: number) {
  if (!Number.isFinite(columns) || columns < 1) return text;
  let size = 0,
    result = '';
  for (const { segment } of segments.segment(text)) {
    const cells = width(segment);
    if (segment === '\n') size = 0;
    else if (size + cells > columns && size) {
      result += '\n';
      size = 0;
    }
    result += segment;
    size += cells;
  }
  return result;
}
export class Node {
  parent: Node | null = null;
  children: Node[] = [];
  props = new Map<string, unknown>();
  constructor(
    readonly name: string,
    public value = '',
  ) {}
  detach() {
    const list = this.parent?.children;
    if (list) list.splice(list.indexOf(this), 1);
    this.parent = null;
  }
  print(columns = Infinity, color = false): string {
    const body =
      this.value.replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f]/g, '') +
      this.children.map((n) => n.print(columns, color)).join('');
    if (this.name !== 'term-text') return body;
    const code = colors.get(String(this.props.get('color')));
    const line = wrap(body, columns);
    return color && code
      ? line
          .split('\n')
          .map((part) => '\x1b[' + code + 'm' + part + '\x1b[0m')
          .join('\n') + '\n'
      : line + '\n';
  }
}
class Renderer extends Renderer2 {
  data = {};
  destroy() {}
  createElement(name: string) {
    return new Node(name);
  }
  createText(value: string) {
    return new Node('#text', value);
  }
  createComment() {
    return new Node('#comment');
  }
  appendChild(parent: Node, child: Node) {
    this.insertBefore(parent, child, null);
  }
  insertBefore(parent: Node, child: Node, before: Node | null) {
    if (child === before) return;
    child.detach();
    child.parent = parent;
    const index = before ? parent.children.indexOf(before) : -1;
    parent.children.splice(
      index < 0 ? parent.children.length : index,
      0,
      child,
    );
  }
  removeChild(_parent: Node | null, child: Node) {
    child.detach();
  }
  selectRootElement(node: Node) {
    return node;
  }
  parentNode(node: Node) {
    return node.parent;
  }
  nextSibling(node: Node) {
    const list = node.parent?.children;
    return list?.[list.indexOf(node) + 1] ?? null;
  }
  setAttribute(node: Node, key: string, value: string) {
    node.props.set(key, value);
  }
  removeAttribute(node: Node, key: string) {
    node.props.delete(key);
  }
  setProperty(node: Node, key: string, value: unknown) {
    node.props.set(key, value);
  }
  setValue(node: Node, value: string) {
    if (node.name === '#text') node.value = value;
  }
  addClass() {}
  removeClass() {}
  setStyle() {}
  removeStyle() {}
  listen(): () => void {
    throw new Error('Unsupported event');
  }
}
export class Factory implements RendererFactory2 {
  end?: () => void;
  readonly root = new Node('root');
  private renderer = new Renderer();
  createRenderer() {
    return this.renderer;
  }
}
