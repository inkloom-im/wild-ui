import { createElement, type ReactNode, type ElementType } from 'react';
import { Alert, AlertAction, AlertDescription, AlertTitle, Badge, Button, Card, CardHeader, CardTitle, CardDescription,
  CardContent, CardFooter, Checkbox, Input, Kbd, Separator, Skeleton, StatCard, Switch, Textarea } from '../src';

const components: Record<string, ElementType> = {
  Alert, AlertAction, AlertDescription, AlertTitle, Badge, Button, Card, CardHeader, CardTitle, CardDescription,
  CardContent, CardFooter, Checkbox, Input, Kbd, Separator, Skeleton, StatCard, Switch, Textarea,
  h2:'h2', h3:'h3', p:'p', strong:'strong', span:'span', div:'div',
};
const attributes: Record<string,string[]> = {
  Button: ['variant','size','disabled','loading'], Alert: ['tone','title'], Badge: ['tone'],
  Input: ['placeholder','defaultValue','disabled'], Textarea: ['placeholder','defaultValue','disabled'],
  Switch: ['label','defaultChecked','disabled'], Checkbox: ['label','defaultChecked','disabled'],
  Skeleton: ['variant','animation'], StatCard: ['label','value'],
};
export const supported = Object.keys(components).filter(k => /^[A-Z]/.test(k));

/** Parse literal JSX as XML. Neither DOM nodes nor user attributes pass through to the output. */
export function preview(source: string, action: (value: string) => void) {
  if (/[{}]|<\s*[!?]/.test(source) || source.length > 20000) throw Error();
  const root = new DOMParser().parseFromString(source,'application/xml').documentElement;
  let count = 0;
  function render(node: Element, depth = 0): ReactNode {
    const tag = node.tagName;
    if (!Object.hasOwn(components,tag) || depth > 12 || ++count > 180) throw Error();
    const props: Record<string, unknown> = { key: count };
    for (const { name, value } of Array.from(node.attributes)) {
      if (!(attributes[tag] ?? []).includes(name)) throw Error();
      props[name] = ['defaultChecked','disabled','loading'].includes(name) ? value === 'true' : value;
    }
    const children = Array.from(node.childNodes).flatMap(child => {
      if (child.nodeType === 1) return [render(child as Element,depth+1)];
      return child.textContent?.trim() ? [child.textContent] : [];
    });
    if (['Input','Textarea','StatCard','Checkbox','Switch','Skeleton','Separator'].includes(tag) && children.length) throw Error();
    if (tag === 'Button') props.onClick = () => action(node.textContent || 'Button');
    if (tag === 'Card') props.className = 'system-example';
    if (tag === 'Input' || tag === 'Textarea') props['aria-label'] = props.placeholder || tag;
    return createElement(components[tag],props,...children);
  }
  return render(root);
}
