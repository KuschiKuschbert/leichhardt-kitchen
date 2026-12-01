// Builds small synthetic Excel workbooks for the click tests: named sheets of text and number cells, nothing real.
const { crc32, deflateRawSync } = require('node:zlib');

const xmlHeader = '<?xml version="1.0" encoding="UTF-8"?>';
const relationshipNS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const workbookNS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const escXml = text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const column = n => { let s = ''; for (n++; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };

function zip(parts) {
  const local = [], central = [];
  let offset = 0;
  for (const [name, text] of parts) {
    const filename = Buffer.from(name), raw = Buffer.from(text), packed = deflateRawSync(raw), checksum = crc32(raw);
    const entry = Buffer.alloc(30);
    entry.writeUInt32LE(0x04034b50, 0); entry.writeUInt16LE(20, 4); entry.writeUInt16LE(8, 8);
    entry.writeUInt32LE(checksum, 14); entry.writeUInt32LE(packed.length, 18); entry.writeUInt32LE(raw.length, 22); entry.writeUInt16LE(filename.length, 26);
    local.push(entry, filename, packed);
    const directory = Buffer.alloc(46);
    directory.writeUInt32LE(0x02014b50, 0); directory.writeUInt16LE(20, 4); directory.writeUInt16LE(20, 6); directory.writeUInt16LE(8, 10);
    directory.writeUInt32LE(checksum, 16); directory.writeUInt32LE(packed.length, 20); directory.writeUInt32LE(raw.length, 24);
    directory.writeUInt16LE(filename.length, 28); directory.writeUInt32LE(offset, 42);
    central.push(directory, filename);
    offset += entry.length + filename.length + packed.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(parts.length, 8); end.writeUInt16LE(parts.length, 10);
  end.writeUInt32LE(central.reduce((sum, b) => sum + b.length, 0), 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, ...central, end]);
}

/* sheets: [{ name, rows: [[cell, ...], ...] }]. A cell is a string, a number, null (empty) or { formula, value }.
   Row 1 is the first array. */
function workbook(sheets) {
  const sheetXml = rows => xmlHeader + '<worksheet xmlns="' + workbookNS + '"><sheetData>' + rows.map((cells, r) =>
    '<row r="' + (r + 1) + '">' + cells.map((v, c) => {
      const ref = column(c) + (r + 1);
      if (v == null) return '';
      if (typeof v === 'object') return '<c r="' + ref + '" t="str"><f>' + escXml(v.formula) + '</f><v>' + escXml(v.value == null ? '' : v.value) + '</v></c>';
      if (typeof v === 'number') return '<c r="' + ref + '"><v>' + v + '</v></c>';
      return '<c r="' + ref + '" t="inlineStr"><is><t>' + escXml(v) + '</t></is></c>';
    }).join('') + '</row>').join('') + '</sheetData></worksheet>';
  const rel = (id, type, target) => '<Relationship Id="' + id + '" Type="' + relationshipNS + '/' + type + '" Target="' + target + '"/>';
  return zip([
    ['_rels/.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rel('wb', 'officeDocument', 'xl/workbook.xml') + '</Relationships>'],
    ['xl/workbook.xml', xmlHeader + '<workbook xmlns="' + workbookNS + '" xmlns:r="' + relationshipNS + '"><sheets>' +
      sheets.map((s, i) => '<sheet name="' + escXml(s.name) + '" sheetId="' + (i + 1) + '" r:id="s' + (i + 1) + '"/>').join('') + '</sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets.map((s, i) => rel('s' + (i + 1), 'worksheet', 'worksheets/sheet' + (i + 1) + '.xml')).join('') + '</Relationships>'],
    ...sheets.map((s, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', sheetXml(s.rows)])
  ]);
}

module.exports = { zip, workbook };
