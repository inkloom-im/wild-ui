import { Button, Dialog, DropdownMenu, Field, Toast, useToast } from '../src';
import { Input } from '../src/input';

type PreviewProps = {
  kind: 'dialog' | 'dropdown-menu' | 'toast' | 'field';
  disabled?: boolean;
  invalid?: boolean;
  report: (message: string) => void;
};

function NotifyButton({ disabled }: { disabled?: boolean }) {
  const toast = useToast();
  return <Button disabled={disabled} onClick={() => toast.add({ title: '已保存预设', description: '此通知不会打断当前操作。' })}>显示通知</Button>;
}

export default function BusinessPreview({ kind, disabled, invalid, report }: PreviewProps) {
  switch (kind) {
    case 'dialog':
      return <Dialog.Root>
        <Dialog.Trigger disabled={disabled}>打开确认框</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>归档预设？</Dialog.Title>
          <Dialog.Description>这里只演示确认流程，不会变更任何业务数据。</Dialog.Description>
          <div className="rw-dialog-actions">
            <Dialog.Close>取消</Dialog.Close>
            <Dialog.Close render={<Button />} onClick={() => report('已确认归档。')}>确认归档</Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Root>;
    case 'dropdown-menu':
      return <DropdownMenu.Root>
        <DropdownMenu.Trigger disabled={disabled}>更多操作</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item onClick={() => report('已选择复制。')}>复制预设</DropdownMenu.Item>
          <DropdownMenu.Item onClick={() => report('已选择归档。')}>归档预设</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>;
    case 'toast':
      return <Toast.Provider>
        <NotifyButton disabled={disabled} />
        <Toast.Viewport closeLabel="关闭通知" />
      </Toast.Provider>;
    case 'field':
      return <Field label="预设名称" description="例如：素材清单" error={invalid ? '请输入预设名称。' : undefined} disabled={disabled} required>
        {attrs => <Input {...attrs} name="preset" />}
      </Field>;
  }
}
