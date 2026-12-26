type Cell = string | number | boolean | null | undefined;
export function excelDay(value: number, epoch1904 = false) {
  if (
    !Number.isFinite(value) ||
    value < 0 ||
    value >= 2958466 ||
    (!epoch1904 && Math.floor(value) === 60)
  )
    throw Error('Invalid date');
  const days = value + (epoch1904 ? 1462 : value < 60 ? 1 : 0);
  const iso = new Date(Date.UTC(1899, 11, 30) + Math.round(days * 86400000)).toISOString();
  return iso.slice(0, Number.isInteger(value) ? 10 : 19);
}
export function letter(index: number) {
  if (!Number.isInteger(index) || index < 0 || index >= 16384) throw Error('Column');
  let result = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26))
    result = String.fromCharCode(65 + ((n - 1) % 26)) + result;
  return result;
}
const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const parts = 'http://schemas.openxmlformats.org/package/2006/relationships';
const xml = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
/** Export multiple worksheets without evaluating interpolated text as formulas. Returns an XLSX Blob. */
export async function workbook(sheets: { name: string; rows: Cell[][] }[]) {
  const { strToU8, zipSync } = await import('fflate');
  const files: Record<string, Uint8Array> = {};
  const names = new Set<string>();
  let size = 0;
  if (!sheets.length || sheets.length > 64) throw Error('Sheets');
  function add(path: string, text: string) {
    const bytes = strToU8('<?xml version="1.0" encoding="UTF-8"?>' + text);
    size += bytes.length;
    if (size > 67108864) throw Error('Export limit');
    files[path] = bytes;
  }
  const links = (entries: string) =>
    '<Relationships xmlns="' + parts + '">' + entries + '</Relationships>';
  add(
    '_rels/.rels',
    links('<Relationship Id="rId1" Type="' + rel + '/officeDocument" Target="xl/workbook.xml"/>'),
  );
  let defs = '',
    references = '',
    types = '';
  sheets.forEach(({ name, rows }, s) => {
    const key = name.trim().toLowerCase(),
      n = s + 1;
    if (
      !key ||
      names.has(key) ||
      name.length > 31 ||
      /[\\/?*:\[\]]/.test(name) ||
      rows.length > 1048576
    )
      throw Error('Sheet');
    names.add(key);
    defs += '<sheet name="' + xml(name) + '" sheetId="' + n + '" r:id="rId' + n + '"/>';
    references +=
      '<Relationship Id="rId' +
      n +
      '" Type="' +
      rel +
      '/worksheet" Target="worksheets/sheet' +
      n +
      '.xml"/>';
    types +=
      '<Override PartName="/xl/worksheets/sheet' +
      n +
      '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    let body = '';
    for (const [i, row] of rows.entries()) {
      body += '<row r="' + (i + 1) + '">';
      row.forEach((value, j) => {
        if (value == null) return;
        const start = '<c r="' + letter(j) + (i + 1) + '"';
        if (typeof value === 'number' && Number.isFinite(value))
          body += start + '><v>' + value + '</v></c>';
        else if (typeof value === 'boolean')
          body += start + ' t="b"><v>' + Number(value) + '</v></c>';
        else
          body +=
            start +
            ' t="inlineStr"><is><t xml:space="preserve">' +
            xml(String(value)) +
            '</t></is></c>';
      });
      body += '</row>';
      if (body.length > 67108864) throw Error('Export limit');
    }
    add(
      'xl/worksheets/sheet' + n + '.xml',
      '<worksheet xmlns="' + main + '"><sheetData>' + body + '</sheetData></worksheet>',
    );
  });
  add(
    'xl/workbook.xml',
    '<workbook xmlns="' + main + '" xmlns:r="' + rel + '"><sheets>' + defs + '</sheets></workbook>',
  );
  add('xl/_rels/workbook.xml.rels', links(references));
  add(
    '[Content_Types].xml',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      types +
      '</Types>',
  );
  return new Blob([Uint8Array.from(zipSync(files, { level: 3 }))], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
