// src/app/core/services/export.service.ts
//
// FIX (TS2307): xlsx is loaded via dynamic import typed as `any` so TypeScript
// does not require the package's type declarations at compile time.
// xlsx must be installed at runtime:  npm install xlsx
//
// Three export formats:
//   1. CSV   — native Blob (zero deps)
//   2. Excel — SheetJS dynamic import
//   3. PDF   — browser print dialog via a new window
import { Injectable, inject } from '@angular/core';

export type ExportFormat = 'csv' | 'excel' | 'pdf';

export interface ExportColumn {
  field:  string;
  header: string;
}

@Injectable({ providedIn: 'root' })
export class ExportService {

  // ── Public API ────────────────────────────────────────────────────────────

  async export(
    data    : Record<string, unknown>[],
    columns : ExportColumn[],
    title   : string,
    format  : ExportFormat,
  ): Promise<void> {
    if (!data.length) {
      console.warn('[ExportService] No data to export.');
      return;
    }
    switch (format) {
      case 'csv':   this.exportCsv(data, columns, title);         break;
      case 'excel': await this.exportExcel(data, columns, title); break;
      case 'pdf':   this.exportPdf(data, columns, title);         break;
    }
  }

  // ── CSV ───────────────────────────────────────────────────────────────────

  private exportCsv(
    data    : Record<string, unknown>[],
    columns : ExportColumn[],
    title   : string,
  ): void {
    const escape = (v: unknown): string => {
      const s = String(v ?? '').replace(/"/g, '""');
      return /[",\n\r]/.test(s) ? `"${s}"` : s;
    };

    const header = columns.map(c => escape(c.header)).join(',');
    const rows   = data.map(row =>
      columns.map(c => escape(row[c.field])).join(',')
    );

    const csv  = [header, ...rows].join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    this.triggerDownload(blob, `${this.sanitise(title)}.csv`);
  }

  // ── Excel (SheetJS / xlsx) ────────────────────────────────────────────────
  // FIX TS2307: dynamic import is typed as `any` — avoids the missing-types
  // error when xlsx is not yet installed.  Once `npm install xlsx` is run the
  // auto-completion works perfectly at runtime.

  private async exportExcel(
    data    : Record<string, unknown>[],
    columns : ExportColumn[],
    title   : string,
  ): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let XLSX: any;
    try {
      // Dynamic import — tree-shakes when not used in other bundles.
      // TypeScript sees `any`, so no TS2307 error even without @types/xlsx.
      XLSX = await import('xlsx');
    } catch {
      throw new Error(
        'xlsx package is not installed. Run: npm install xlsx',
      );
    }

    const displayRows = data.map(row => {
      const out: Record<string, unknown> = {};
      for (const col of columns) {
        out[col.header] = row[col.field] ?? '';
      }
      return out;
    });

    const ws = XLSX.utils.json_to_sheet(displayRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data');
    ws['!cols'] = columns.map(c => ({ wch: Math.max(c.header.length, 12) }));
    XLSX.writeFile(wb, `${this.sanitise(title)}.xlsx`);
  }

  // ── PDF (browser print) ───────────────────────────────────────────────────

  private exportPdf(
    data    : Record<string, unknown>[],
    columns : ExportColumn[],
    title   : string,
  ): void {
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      throw new Error('Pop-up blocked. Please allow pop-ups for this site.');
    }

    const tableHead = columns.map(c => `<th>${c.header}</th>`).join('');
    const tableBody = data
      .map(row =>
        `<tr>${columns.map(c => `<td>${row[c.field] ?? ''}</td>`).join('')}</tr>`
      )
      .join('');

    win.document.write(`<!DOCTYPE html><html><head>
      <meta charset="utf-8"/><title>${title}</title>
      <style>
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:'DM Sans',Arial,sans-serif;padding:24px;color:#0f172a}
        h1{font-size:18px;font-weight:700;margin-bottom:4px;color:#2B3EC6}
        p.meta{font-size:11px;color:#64748b;margin-bottom:16px}
        table{width:100%;border-collapse:collapse;font-size:12px}
        th{background:#2B3EC6;color:#fff;padding:8px 10px;text-align:left;font-weight:600}
        td{padding:7px 10px;border-bottom:1px solid #e2e8f0}
        tr:nth-child(even) td{background:#f8fafc}
        @media print{body{padding:0}}
      </style></head><body>
      <h1>${title}</h1>
      <p class="meta">Generated: ${new Date().toLocaleString()} · ${data.length} records</p>
      <table><thead><tr>${tableHead}</tr></thead><tbody>${tableBody}</tbody></table>
      <script>
        window.onload=function(){window.print();window.onafterprint=function(){window.close();}};
      </script></body></html>`);
    win.document.close();
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  private triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a   = Object.assign(document.createElement('a'), {
      href: url, download: filename, style: 'display:none',
    });
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }

  private sanitise(name: string): string {
    return name.replace(/[^a-zA-Z0-9_\- ]/g, '').trim().replace(/ +/g, '_');
  }
}