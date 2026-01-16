import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper, NodeViewProps } from '@tiptap/react';
import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    mermaid: {
      insertMermaidDiagram: (code?: string) => ReturnType;
    };
  }
}

// Initialize Mermaid with configuration
mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  securityLevel: 'loose',
  fontFamily: 'Inter, system-ui, sans-serif',
});

/**
 * React component to render Mermaid diagrams
 */
function MermaidNodeView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [code, setCode] = useState(node.attrs.code);
  const [error, setError] = useState<string | null>(null);
  const [svgContent, setSvgContent] = useState<string>('');

  // Render the diagram
  useEffect(() => {
    const renderDiagram = async () => {
      if (!containerRef.current || !code) return;

      try {
        // Generate unique ID for this diagram
        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;

        // Validate and render
        const { svg } = await mermaid.render(id, code);
        setSvgContent(svg);
        setError(null);
      } catch (err) {
        console.error('Mermaid rendering error:', err);
        setError(err instanceof Error ? err.message : 'Failed to render diagram');
        setSvgContent('');
      }
    };

    if (!isEditing) {
      renderDiagram();
    }
  }, [code, isEditing]);

  const handleSave = () => {
    updateAttributes({ code });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setCode(node.attrs.code);
    setIsEditing(false);
  };

  return (
    <NodeViewWrapper className="mermaid-node-view">
      <div className="my-4 border rounded-lg overflow-hidden bg-white">
        {isEditing ? (
          // Edit mode
          <div className="p-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">
                Edit Mermaid Diagram
              </label>
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  className="px-3 py-1 bg-primary text-white text-sm rounded hover:bg-primary/90"
                  type="button"
                >
                  Save
                </button>
                <button
                  onClick={handleCancel}
                  className="px-3 py-1 bg-gray-200 text-gray-700 text-sm rounded hover:bg-gray-300"
                  type="button"
                >
                  Cancel
                </button>
                <button
                  onClick={deleteNode}
                  className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700"
                  type="button"
                >
                  Delete
                </button>
              </div>
            </div>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full h-64 p-3 font-mono text-sm border rounded focus:ring-2 focus:ring-primary focus:border-transparent"
              placeholder="graph TD&#10;  A[Start] --> B[End]"
            />
            <p className="mt-2 text-xs text-gray-500">
              Use Mermaid syntax. See{' '}
              <a
                href="https://mermaid.js.org/syntax/flowchart.html"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                Mermaid documentation
              </a>
            </p>
          </div>
        ) : (
          // View mode
          <div className="relative group">
            {/* Edit button overlay */}
            <button
              onClick={() => setIsEditing(true)}
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity px-3 py-1 bg-white border shadow-sm text-sm rounded hover:bg-gray-50 z-10"
              type="button"
            >
              Edit Diagram
            </button>

            {/* Rendered diagram */}
            <div className="p-6 bg-gray-50 flex items-center justify-center min-h-[200px]">
              {error ? (
                <div className="text-center p-4">
                  <div className="text-red-600 text-sm font-medium mb-2">
                    Failed to render diagram
                  </div>
                  <div className="text-xs text-gray-600 mb-3">{error}</div>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="px-3 py-1 bg-red-100 text-red-700 text-sm rounded hover:bg-red-200"
                    type="button"
                  >
                    Edit Code
                  </button>
                </div>
              ) : svgContent ? (
                <div
                  ref={containerRef}
                  dangerouslySetInnerHTML={{ __html: svgContent }}
                  className="mermaid-diagram"
                />
              ) : (
                <div className="text-gray-400 text-sm">Loading diagram...</div>
              )}
            </div>
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

/**
 * Mermaid diagram extension for TipTap
 * Renders interactive Mermaid diagrams in the editor
 */
export const MermaidExtension = Node.create({
  name: 'mermaid',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      code: {
        default: 'graph TD\n  A[Start] --> B[End]',
        parseHTML: (element) => element.getAttribute('data-code'),
        renderHTML: (attributes) => ({
          'data-code': attributes.code,
        }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="mermaid"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'mermaid', class: 'mermaid-block' }),
      ['pre', {}, HTMLAttributes.code],
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MermaidNodeView);
  },

  addCommands() {
    return {
      insertMermaidDiagram:
        (code?: string) =>
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ({ commands }: any) => {
          return commands.insertContent({
            type: this.name,
            attrs: {
              code: code || 'graph TD\n  A[Start] --> B[End]',
            },
          });
        },
    };
  },
});
