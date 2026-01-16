/**
 * PDF Export functionality
 * Uses Puppeteer to render HTML to PDF
 */

import puppeteer from 'puppeteer';

export interface PDFExportOptions {
  title: string;
  content: string;
  metadata?: {
    author?: string;
    subject?: string;
    keywords?: string;
  };
}

/**
 * Generate PDF from HTML content using Puppeteer
 */
export async function generatePDF(options: PDFExportOptions): Promise<Buffer> {
  const html = buildHTML(options);

  let browser;
  try {
    // Launch Puppeteer browser
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    });

    const page = await browser.newPage();

    // Set content and wait for page to load
    await page.setContent(html, {
      waitUntil: 'networkidle0',
    });

    // Generate PDF with proper formatting
    const pdf = await page.pdf({
      format: 'A4',
      margin: {
        top: '20mm',
        right: '20mm',
        bottom: '20mm',
        left: '20mm',
      },
      printBackground: true,
      preferCSSPageSize: false,
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate: `
        <div style="width: 100%; font-size: 10px; text-align: center; color: #999; padding: 10px;">
          <span class="pageNumber"></span> / <span class="totalPages"></span>
        </div>
      `,
    });

    return pdf;
  } catch (error) {
    console.error('PDF generation error:', error);
    throw new Error(`Failed to generate PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

/**
 * Build HTML for PDF generation
 */
function buildHTML(options: PDFExportOptions): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${options.title}</title>
  <meta name="author" content="${options.metadata?.author || 'SpecOrchestrator'}" />
  <meta name="subject" content="${options.metadata?.subject || options.title}" />
  <meta name="keywords" content="${options.metadata?.keywords || 'specification, requirements'}" />
  <style>
    @page {
      size: A4;
      margin: 20mm;
    }

    * {
      box-sizing: border-box;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      margin: 0;
      padding: 0;
    }

    h1 {
      color: #1a1a1a;
      margin-top: 0;
      margin-bottom: 16px;
      font-size: 28px;
      font-weight: 700;
      page-break-after: avoid;
    }

    h2 {
      color: #2a2a2a;
      margin-top: 32px;
      margin-bottom: 12px;
      font-size: 22px;
      font-weight: 600;
      page-break-after: avoid;
      border-bottom: 2px solid #e5e7eb;
      padding-bottom: 8px;
    }

    h3 {
      color: #3a3a3a;
      margin-top: 24px;
      margin-bottom: 10px;
      font-size: 18px;
      font-weight: 600;
      page-break-after: avoid;
    }

    h4 {
      color: #4a4a4a;
      margin-top: 20px;
      margin-bottom: 8px;
      font-size: 16px;
      font-weight: 600;
    }

    p {
      margin: 12px 0;
      orphans: 3;
      widows: 3;
    }

    pre {
      background: #f8f9fa;
      padding: 16px;
      border-radius: 6px;
      border: 1px solid #e5e7eb;
      overflow-x: auto;
      font-size: 13px;
      line-height: 1.5;
      page-break-inside: avoid;
    }

    code {
      background: #f1f3f5;
      padding: 2px 6px;
      border-radius: 3px;
      font-family: 'Monaco', 'Menlo', 'Courier New', monospace;
      font-size: 13px;
      color: #e11d48;
    }

    table {
      border-collapse: collapse;
      width: 100%;
      margin: 16px 0;
      page-break-inside: avoid;
    }

    th, td {
      border: 1px solid #d1d5db;
      padding: 10px 12px;
      text-align: left;
    }

    th {
      background: #f3f4f6;
      font-weight: 600;
      color: #1f2937;
    }

    ul, ol {
      margin: 12px 0;
      padding-left: 24px;
    }

    li {
      margin: 6px 0;
    }

    blockquote {
      border-left: 4px solid #4f46e5;
      padding-left: 16px;
      margin: 16px 0;
      color: #555;
      font-style: italic;
    }

    a {
      color: #4f46e5;
      text-decoration: none;
    }

    a:hover {
      text-decoration: underline;
    }

    hr {
      border: none;
      border-top: 1px solid #e5e7eb;
      margin: 24px 0;
    }

    .page-break {
      page-break-before: always;
    }

    .no-break {
      page-break-inside: avoid;
    }

    @media print {
      body {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    }
  </style>
</head>
<body>
  <div class="no-break">
    <h1>${options.title}</h1>
    ${options.metadata?.author ? `<p><strong>Author:</strong> ${options.metadata.author}</p>` : ''}
    <p><strong>Generated:</strong> ${new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })}</p>
    <hr />
  </div>
  ${options.content}
  <hr />
  <p style="text-align: center; color: #999; font-size: 12px; margin-top: 32px;">
    Generated by SpecOrchestrator Enterprise
  </p>
</body>
</html>
  `;
}
