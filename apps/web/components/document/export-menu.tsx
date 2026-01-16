'use client';

import { useState } from 'react';
import { Download, FileText, File, Table } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

interface ExportMenuProps {
  documentId: string;
  documentTitle: string;
  documentType: string;
}

export function ExportMenu({ documentId, documentTitle, documentType }: ExportMenuProps) {
  const [loading, setLoading] = useState(false);

  const handleExport = async (exportType: 'pdf' | 'markdown' | 'csv') => {
    setLoading(true);

    try {
      const endpoint =
        exportType === 'csv'
          ? '/api/export/csv'
          : exportType === 'pdf'
          ? '/api/export/pdf'
          : '/api/export/markdown';

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId,
          exportType: exportType === 'csv' ? 'tasks' : undefined,
        }),
      });

      if (!response.ok) {
        throw new Error('Export failed');
      }

      // Download the file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${documentTitle}.${
        exportType === 'markdown' ? 'md' : exportType
      }`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export document');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DropdownMenu
      trigger={
        <Button variant="outline" size="sm" disabled={loading}>
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      }
    >
      <DropdownMenuItem onClick={() => handleExport('markdown')}>
        <FileText className="h-4 w-4 mr-2" />
        Markdown (.md)
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => handleExport('pdf')}>
        <File className="h-4 w-4 mr-2" />
        PDF (.pdf)
      </DropdownMenuItem>
      {(documentType === 'engineering' || documentType === 'master_spec') && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => handleExport('csv')}>
            <Table className="h-4 w-4 mr-2" />
            Tasks to CSV (.csv)
          </DropdownMenuItem>
        </>
      )}
    </DropdownMenu>
  );
}
