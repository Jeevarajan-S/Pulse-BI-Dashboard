const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const XLSX = require('xlsx');

/**
 * Parses an uploaded CSV or Excel file into an array of plain objects,
 * keyed by the header row.
 * @param {string} filePath - absolute path to the uploaded file
 * @returns {Array<Object>}
 */
const parseFileToRecords = (filePath) => {
  const ext = path.extname(filePath).toLowerCase();

  if (ext === '.csv') {
    const content = fs.readFileSync(filePath, 'utf8');
    return parse(content, {
      columns: (header) => header.map((h) => h.trim().toLowerCase().replace(/\s+/g, '_')),
      skip_empty_lines: true,
      trim: true,
    });
  }

  if (ext === '.xlsx' || ext === '.xls') {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: null, raw: false });
    // Normalize header keys the same way as CSV
    return rows.map((row) => {
      const normalized = {};
      Object.keys(row).forEach((key) => {
        const normalizedKey = key.trim().toLowerCase().replace(/\s+/g, '_');
        normalized[normalizedKey] = row[key];
      });
      return normalized;
    });
  }

  throw new Error('Unsupported file type for import');
};

module.exports = { parseFileToRecords };
