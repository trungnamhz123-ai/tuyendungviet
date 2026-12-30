export interface ExcelSheet {
  name: string;
  headers: string[];
  rows: Array<Array<string | number | boolean | null | undefined>>;
}

function escapeXml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeSheetName(raw: string, fallbackIndex: number): string {
  const cleaned = raw
    .replace(/[:\\/?*\[\]]/g, '_')
    .trim()
    .slice(0, 31);
  return cleaned || `Sheet_${fallbackIndex + 1}`;
}

/**
 * Xuất nhiều sheet dữ liệu thành file Excel (.xls - SpreadsheetML XML)
 * Hỗ trợ tiếng Việt UTF-8 đầy đủ, nhiều tab sheet và nhận diện kiểu số trong Excel.
 */
export function exportToExcel(fileName: string, sheets: ExcelSheet[]): void {
  if (typeof window === 'undefined' || sheets.length === 0) return;

  const worksheetsXml = sheets
    .map((sheet, idx) => {
      const sheetName = escapeXml(sanitizeSheetName(sheet.name, idx));

      const headerCells = sheet.headers
        .map(
          (h) =>
            `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`
        )
        .join('');

      const rowsXml = sheet.rows
        .map((row) => {
          const cells = row
            .map((cell) => {
              if (typeof cell === 'number' && Number.isFinite(cell)) {
                return `<Cell><Data ss:Type="Number">${cell}</Data></Cell>`;
              }
              if (typeof cell === 'boolean') {
                return `<Cell><Data ss:Type="String">${cell ? 'Có' : 'Không'}</Data></Cell>`;
              }
              return `<Cell><Data ss:Type="String">${escapeXml(cell ?? '')}</Data></Cell>`;
            })
            .join('');
          return `<Row>${cells}</Row>`;
        })
        .join('');

      return `
  <Worksheet ss:Name="${sheetName}">
    <Table>
      <Row>${headerCells}</Row>
      ${rowsXml}
    </Table>
  </Worksheet>`;
    })
    .join('');

  const workbookXml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Font ss:FontName="Arial" ss:Size="10"/>
    </Style>
    <Style ss:ID="Header">
      <Font ss:FontName="Arial" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#DB2777" ss:Pattern="Solid"/>
    </Style>
  </Styles>
  ${worksheetsXml}
</Workbook>`;

  const safeName = fileName.endsWith('.xls') ? fileName : `${fileName}.xls`;
  const blob = new Blob(['\uFEFF' + workbookXml], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', safeName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
