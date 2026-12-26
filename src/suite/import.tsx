'use client';
import { useRef, useState } from 'react';
import { Collapsible } from '../collapsible.js';
import { ControlSelect } from '../control-select.js';
import { Button } from '../button.js';
import { FilePicker } from '../file-picker.js';
import { useLocale } from '../locale.js';

export function parseDelimited(source: string, delimiter = ',') {
  if (source.length > 4_194_304) throw Error('4 MiB');
  const rows: string[][] = [],
    line: string[] = [];
  let value = '',
    quoted = false,
    ended = false,
    cells = 0;
  const push = () => {
    if (++cells > 100000 || line.length >= 256) throw Error('Cell limit');
    line.push(value);
    value = '';
    ended = false;
  };
  const finish = () => {
    push();
    rows.push(line.splice(0));
  };
  source = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c !== '"') value += c;
      else if (source[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = false;
        ended = true;
      }
    } else if (c === delimiter) push();
    else if (c === '\n') finish();
    else if (ended) throw Error('Invalid quote');
    else if (c === '"' && !value) quoted = true;
    else value += c;
  }
  if (quoted) throw Error('Unclosed quote');
  if (line.length || value || ended) finish();
  return rows;
}
import { excelDay } from '../workspace/xlsx.js';
async function excel(file: File) {
  const { Unzip, UnzipInflate } = await import('fflate');
  let remaining = 8 * 1024 * 1024;
  const xml = new Map<string, Document>();
  const zip = new Unzip(part => {
    if (
      part.name !== 'xl/_rels/workbook.xml.rels' &&
      !/^xl\/(sharedStrings|styles|workbook|worksheets\/sheet\d+)\.xml(?:\.rels)?$/.test(part.name)
    )
      return;
    const chunks: Uint8Array[] = [];
    part.ondata = (error, bytes, final) => {
      if (error || (remaining -= bytes.length) < 0) throw Error('Workbook size');
      chunks.push(bytes);
      if (final) {
        const decoder = new TextDecoder();
        const text =
          chunks.map(x => decoder.decode(x, { stream: true })).join('') + decoder.decode();
        if (/<!DOCTYPE/i.test(text)) throw Error('XML');
        const doc = new DOMParser().parseFromString(text, 'application/xml');
        if (doc.querySelector('parsererror')) throw Error('XML');
        xml.set(part.name, doc);
      }
    };
    part.start();
  });
  zip.register(UnzipInflate);
  const bytes = new Uint8Array(await file.arrayBuffer());
  for (let i = 0; i < bytes.length; i += 2048)
    zip.push(bytes.subarray(i, i + 2048), i + 2048 >= bytes.length);
  const shared = Array.from(
    xml.get('xl/sharedStrings.xml')?.getElementsByTagName('si') ?? [],
    x => x.textContent ?? '',
  );
  const book = xml.get('xl/workbook.xml'),
    styles = xml.get('xl/styles.xml');
  const epoch = /^(1|true)$/.test(
    book?.querySelector('workbookPr')?.getAttribute('date1904') ?? '',
  );
  const formats = new Set([
    14, 15, 16, 17, 22, 27, 28, 29, 30, 31, 34, 35, 36, 50, 51, 52, 53, 54, 55, 56, 57, 58,
  ]);
  for (const f of styles?.querySelectorAll('numFmt') ?? []) {
    const text = (f.getAttribute('formatCode') ?? '').replace(/"[^"]*"|\[[^\]]*\]/g, '');
    if (/[yd]/i.test(text)) formats.add(Number(f.getAttribute('numFmtId')));
  }
  const dates = Array.from(styles?.querySelectorAll('cellXfs > xf') ?? [], f =>
    formats.has(Number(f.getAttribute('numFmtId'))),
  );
  const links = new Map(
    Array.from(xml.get('xl/_rels/workbook.xml.rels')?.querySelectorAll('Relationship') ?? [], r => [
      r.getAttribute('Id'),
      r.getAttribute('Target'),
    ]),
  );
  const names = new Map(
    Array.from(book?.querySelectorAll('sheet') ?? [], s => [
      links.get(s.getAttribute('r:id'))?.split('/').pop(),
      s.getAttribute('name'),
    ]),
  );
  let count = 0;
  return [...xml]
    .filter(([k]) => k.startsWith('xl/worksheets/'))
    .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
    .map(([key, sheet]) => ({
      name: names.get(key.split('/').pop()) ?? key.split('/').pop()!,
      rows: Array.from(sheet.getElementsByTagName('row'), r => {
        const line: string[] = [];
        for (const c of Array.from(r.getElementsByTagName('c'))) {
          const ref = c.getAttribute('r')?.match(/^[A-Z]+/)?.[0];
          const index = ref
            ? [...ref].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1
            : line.length;
          if (index >= 256 || ++count > 100000) throw Error('Cell limit');
          const v = c.getElementsByTagName('v')[0]?.textContent ?? '';
          const t = c.getAttribute('t');
          line[index] =
            (!t || t === 'n') && v && dates[Number(c.getAttribute('s'))]
              ? excelDay(+v, epoch)
              : t === 's'
                ? (shared[Number(v)] ?? '')
                : t === 'inlineStr'
                  ? (c.textContent ?? '')
                  : t === 'b'
                    ? String(v === '1')
                    : v;
        }
        return Array.from(line, v => v ?? '');
      }),
    }));
}

/** Local CSV, TSV or XLSX sheet preview. Only mapped values are passed to the host. */
export function ImportPreview({
  fields,
  onImport,
  validate,
}: {
  validate?: (record: Record<string, string>, row: number) => string | undefined;
  fields: readonly { key: string; label: string }[];
  onImport: (rows: Record<string, string>[]) => void | Promise<void>;
}) {
  const en = useLocale() === 'en-US';
  const [rows, load] = useState<string[][]>([]),
    [map, assign] = useState<number[]>([]);
  const [busy, set] = useState(false),
    [notice, say] = useState('');
  const request = useRef(0);
  const [sheets, remember] = useState<{ name: string; rows: string[][] }[]>([]),
    [errors, report] = useState<string[]>([]);
  function select(data: string[][]) {
    report([]);
    say('');
    load(data.length > 1 ? data : []);
    if (data.length < 2) {
      say(en ? 'Empty worksheet' : '空工作表');
      return;
    }
    assign(fields.map(f => data[0].findIndex(x => x === f.key || x === f.label)));
  }
  async function read(file: File) {
    const token = ++request.current;
    set(true);
    say('');
    load([]);
    remember([]);
    report([]);
    try {
      if (!file || file.size > 4194304) throw Error();
      const data = /\.xlsx$/i.test(file.name)
        ? await excel(file)
        : [
            {
              name: file.name,
              rows: parseDelimited(await file.text(), /\.tsv$/i.test(file.name) ? '\t' : ','),
            },
          ];
      if (token !== request.current) return;
      if (!data.length) throw Error();
      remember(data);
      select(data[0].rows);
    } catch {
      say(en ? 'Invalid file or size limit exceeded' : '文件无效或超过大小限制');
    } finally {
      if (token === request.current) set(false);
    }
  }
  const mappings = [
    { value: '-1', label: '—' },
    ...(rows[0] ?? []).map((label, j) => ({ value: String(j), label })),
  ];
  return (
    <div className="rw-pro-stack">
      <FilePicker
        label={en ? 'Open spreadsheet' : '选择 CSV / TSV / XLSX'}
        accept=".csv,.tsv,.xlsx"
        disabled={busy}
        onSelect={files => void read(files[0])}
      />
      {sheets.length > 1 && (
        <ControlSelect
          label={en ? 'Worksheet' : '工作表'}
          defaultValue="0"
          options={sheets.map((sheet, index) => ({ value: String(index), label: sheet.name }))}
          onValueChange={value => {
            if (value !== '') select(sheets[+value].rows);
          }}
        />
      )}
      {!!errors.length && (
        <Collapsible.Root defaultOpen>
          <Collapsible.Trigger>
            {en ? 'Errors' : '错误'} · {errors.length}
          </Collapsible.Trigger>
          <Collapsible.Panel>
            <pre>{errors.slice(0, 100).join('\n')}</pre>
          </Collapsible.Panel>
        </Collapsible.Root>
      )}
      {!!rows.length && (
        <>
          <div className="rw-pro-row">
            {fields.map((f, i) => (
              <label key={f.key}>
                {f.label}
                <ControlSelect
                  value={String(map[i] ?? -1)}
                  options={mappings}
                  onValueChange={value => {
                    if (value !== '') assign(fields.map((_, j) => (i === j ? +value : map[j])));
                  }}
                />
              </label>
            ))}
          </div>
          <div className="rw-edit-grid">
            <table>
              <thead>
                <tr>
                  {fields.map(f => (
                    <th key={f.key}>{f.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(1, 6).map((r, i) => (
                  <tr key={i}>
                    {fields.map((f, j) => (
                      <td key={f.key}>{r[map[j]]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button
            disabled={busy || !map.some(i => i >= 0)}
            onClick={async () => {
              set(true);
              say('');
              try {
                const records = rows
                  .slice(1)
                  .map(r =>
                    Object.fromEntries(
                      fields.flatMap((f, j) => (map[j] >= 0 ? [[f.key, r[map[j]] ?? '']] : [])),
                    ),
                  );
                const issues = records.flatMap((r, i) => {
                  const reason = validate?.(r, i + 2);
                  return reason ? ['#' + (i + 2) + ' · ' + reason] : [];
                });
                report(issues);
                if (issues.length) return;
                await onImport(records);
                remember([]);
                load([]);
                say(en ? 'Imported' : '已导入');
              } catch {
                say(en ? 'Import failed' : '导入失败，请核对映射和值');
              } finally {
                set(false);
              }
            }}
          >
            {en ? 'Import' : '确认导入'} · {rows.length - 1}
          </Button>
        </>
      )}
      <span role="status">{notice}</span>
    </div>
  );
}
