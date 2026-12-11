'use client';

import { useId, type ReactNode } from 'react';
import { Button } from './button.js';
import { FilePicker, type FilePickerProps } from './file-picker.js';
import { InputGroup, InputGroupAddon } from './input-group.js';
import { AttachmentItem, type AttachmentItemProps } from './attachment-item.js';

export interface ChatAttachment extends Pick<AttachmentItemProps, 'name' | 'detail' | 'state' | 'progress' | 'media'> { id: string }
export interface AttachmentProps {
  items: readonly ChatAttachment[]; onAdd: (files: File[]) => void; onRemove: (id: string) => void;
  onRetry?: (id: string) => void;
  accept?: string; disabled?: boolean; error?: string;
  multiple?: boolean; triggerLabel?: string; renderTrigger?: FilePickerProps['renderTrigger'];
}
export function Attachment({ items, onAdd, onRemove, onRetry, accept, disabled, error, multiple = true, triggerLabel, renderTrigger }: AttachmentProps) {
  const statusId = useId();
  const errorId = useId();
  return <fieldset className="rw-attachments" disabled={disabled}>
    <legend>附件</legend>
    <div className="rw-attachments-picker">
      <FilePicker accept={accept} multiple={multiple} disabled={disabled} onSelect={onAdd}
        label={triggerLabel} renderTrigger={renderTrigger} descriptionId={error ? statusId + ' ' + errorId : statusId} />
      <span id={statusId} className="rw-attachments-status" role="status">
        {items.length ? '已选 ' + items.length + ' 个附件' : '尚未添加附件'}
      </span>
    </div>
    {items.length > 0 && <ul>{items.map(({id, ...item}) => <AttachmentItem key={id} {...item}
      onRemove={() => onRemove(id)} onRetry={onRetry ? () => onRetry(id) : undefined} />)}</ul>}
    {error && <p id={errorId} role="alert">{error}</p>}
  </fieldset>;
}

export interface PromptInputProps {
  value: string; onChange: (value: string) => void; onSend: () => void; onStop?: () => void;
  busy?: boolean; disabled?: boolean; label?: string; placeholder?: string; children?: ReactNode; toolbar?: ReactNode;
}
export function PromptInput({ value, onChange, onSend, onStop, busy, disabled, label = '提示词', placeholder, children, toolbar }: PromptInputProps) {
  const id = useId();
  const canSend = !disabled && !busy && Boolean(value.trim());
  return <form className="rw-prompt-input" onSubmit={event => { event.preventDefault(); if (canSend) onSend(); }}>
    <label htmlFor={id}>{label}</label>
    <InputGroup>
    {children && <InputGroupAddon placement="start">{children}</InputGroupAddon>}
    <textarea id={id} className="rw-input" rows={3} placeholder={placeholder} value={value} disabled={disabled} onChange={event => onChange(event.target.value)}
      onKeyDown={event => {
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229 && !event.repeat) {
          event.preventDefault(); if (canSend) onSend();
        }
      }} />
    <InputGroupAddon className="rw-prompt-actions"><div className="rw-prompt-tools">{toolbar ?? <small>Enter 发送 · Shift + Enter 换行</small>}</div>
      {busy && onStop ? <Button variant="secondary" onClick={onStop} disabled={disabled}>停止生成</Button>
        : <Button type="submit" disabled={!canSend}>发送</Button>}
    </InputGroupAddon>
    </InputGroup>
  </form>;
}

export interface ChatMessage { id: string; role: 'user' | 'assistant'; content: ReactNode; status?: 'streaming' | 'error' | 'stopped' }
export interface MessageListProps { messages: readonly ChatMessage[]; empty?: ReactNode; onRetry?: (id: string) => void; retryDisabled?: boolean }
export function MessageList({ messages, empty = '还没有消息。', onRetry, retryDisabled }: MessageListProps) {
  if (!messages.length) return <div className="rw-chat-empty">{empty}</div>;
  return <section className="rw-chat-log" aria-label="对话消息"><ol>{messages.map(item => <li key={item.id} data-role={item.role}>
    <strong>{item.role === 'user' ? '你' : '助手'}</strong>
    <div className="rw-chat-content">{item.content}</div>
    {item.status === 'streaming' && <small role="status">生成中</small>}
    {item.status === 'stopped' && <small role="status">已停止</small>}
    {item.status === 'error' && <div><small role="status">生成失败</small>{onRetry && <Button size="sm" variant="secondary" disabled={retryDisabled} onClick={() => onRetry(item.id)}>重试</Button>}</div>}
  </li>)}</ol></section>;
}
