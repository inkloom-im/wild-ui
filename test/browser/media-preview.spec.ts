import { expect, test, type Page } from '@playwright/test';

function silentWav() {
  const rate = 16000;
  const bytes = Buffer.alloc(44 + rate * 8 * 2);
  bytes.write('RIFF', 0);
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(rate, 24); bytes.writeUInt32LE(rate * 2, 28);
  bytes.writeUInt16LE(2, 32); bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36); bytes.writeUInt32LE(bytes.length - 44, 40);
  return bytes;
}

function samplePdf() {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << >> >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, i) => {
    const offset = pdf.length;
    pdf += (i + 1) + ' 0 obj\n' + object + '\nendobj\n';
    return offset;
  });
  const start = pdf.length;
  pdf += 'xref\n0 4\n0000000000 65535 f \n' + offsets.map(x => String(x).padStart(10, '0') + ' 00000 n \n').join('');
  return Buffer.from(pdf + 'trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
}

async function attachments(page: Page) {
  await page.goto('/#/patterns/1.2');
  await page.getByRole('navigation', { name: '应用' }).getByRole('button', { name: '智能对话', exact: true }).click();
  await page.getByRole('button', { name: '提示词与附件', exact: true }).click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'), page.getByRole('button', { name: '添加附件', exact: true }).click(),
  ]);
  return chooser;
}

test('local audio uses Wild playback, seeking, volume, mute and error recovery', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await (await attachments(page)).setFiles([
    { name: 'synthetic.wav', mimeType: 'audio/wav', buffer: silentWav() },
    { name: 'corrupt.wav', mimeType: 'audio/wav', buffer: Buffer.from('not a WAV') },
  ]);
  const valid = page.getByRole('group', { name: 'synthetic.wav', exact: true });
  const audio = valid.locator('audio');
  const timeline = valid.getByRole('slider', { name: '播放进度', exact: true });
  await expect(timeline).toBeEnabled();
  await expect(page.locator('audio[controls]')).toHaveCount(0);
  await valid.getByRole('button', { name: '试听', exact: true }).press('Enter');
  await expect.poll(() => audio.evaluate(el => (el as HTMLAudioElement).paused)).toBe(false);
  await valid.getByRole('button', { name: '暂停', exact: true }).click();
  await expect.poll(() => audio.evaluate(el => (el as HTMLAudioElement).paused)).toBe(true);
  await timeline.press('Home');
  await timeline.press('ArrowRight');
  await expect.poll(() => audio.evaluate(el => (el as HTMLAudioElement).currentTime)).toBeGreaterThan(0);
  await valid.getByRole('button', { name: '更多控制', exact: true }).click();
  await valid.getByRole('slider', { name: '音量', exact: true }).press('ArrowLeft');
  await expect.poll(() => audio.evaluate(el => (el as HTMLAudioElement).volume)).toBeLessThan(1);
  const mute = valid.getByRole('button', { name: '静音', exact: true });
  await mute.press('Enter');
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => audio.evaluate(el => (el as HTMLAudioElement).muted)).toBe(true);

  const invalid = page.getByRole('group', { name: 'corrupt.wav', exact: true });
  const retry = invalid.getByRole('button', { name: '重试试听', exact: true });
  await expect(invalid.getByRole('status')).toHaveText('无法试听这段音频，请重试或下载原件。');
  await retry.click();
  await expect(retry).toBeVisible();
  await expect(invalid.getByRole('link', { name: '下载音频', exact: true })).toHaveAttribute('download', 'corrupt.wav');
  await expect(page.locator('audio[controls]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('PDF is an explicit original-file card rather than an embedded browser toolbar', async ({ page }) => {
  await (await attachments(page)).setFiles({ name: 'synthetic.pdf', mimeType: 'application/pdf', buffer: samplePdf() });
  const card = page.locator('figure.rw-preview-local').filter({ hasText: 'synthetic.pdf' });
  await expect(card).toContainText('PDF');
  await expect(card.locator('object, embed, iframe')).toHaveCount(0);
  const open = card.getByRole('link', { name: '在新标签页打开 PDF', exact: true });
  const download = card.getByRole('link', { name: '下载原件', exact: true });
  await expect(open).toHaveClass(/rw-button/);
  await expect(open).toHaveAttribute('target', '_blank');
  await expect(open).toHaveAttribute('rel', 'noopener noreferrer');
  const original = await open.getAttribute('href');
  expect(original).toMatch(/^blob:/);
  await expect(download).toHaveAttribute('href', original!);
  await expect(download).toHaveAttribute('download', 'synthetic.pdf');
  await open.focus();
  await expect(open).toBeFocused();
  const [saved] = await Promise.all([page.waitForEvent('download'), download.press('Enter')]);
  expect(saved.suggestedFilename()).toBe('synthetic.pdf');
});
