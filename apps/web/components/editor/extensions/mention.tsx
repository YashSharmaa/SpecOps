import Mention from '@tiptap/extension-mention';
import { ReactRenderer } from '@tiptap/react';
import tippy, { Instance as TippyInstance } from 'tippy.js';
import React, { forwardRef, useImperativeHandle, useState } from 'react';
import Image from 'next/image';

interface MentionItem {
  id: string;
  label: string;
  email: string;
  avatarUrl?: string;
}

interface MentionListProps {
  items: MentionItem[];
  command: (item: MentionItem) => void;
}

interface MentionListRef {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

// SuggestionProps - using any for TipTap's complex internal types
// This is acceptable for third-party library integration
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SuggestionProps = any;

/**
 * Mention suggestion list component
 */
const MentionList = forwardRef<MentionListRef, MentionListProps>((props, ref) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const selectItem = (index: number) => {
    const item = props.items[index];
    if (item) {
      props.command(item);
    }
  };

  const upHandler = () => {
    setSelectedIndex((selectedIndex + props.items.length - 1) % props.items.length);
  };

  const downHandler = () => {
    setSelectedIndex((selectedIndex + 1) % props.items.length);
  };

  const enterHandler = () => {
    selectItem(selectedIndex);
  };

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }: { event: KeyboardEvent }) => {
      if (event.key === 'ArrowUp') {
        upHandler();
        return true;
      }

      if (event.key === 'ArrowDown') {
        downHandler();
        return true;
      }

      if (event.key === 'Enter') {
        enterHandler();
        return true;
      }

      return false;
    },
  }));

  if (props.items.length === 0) {
    return (
      <div className="mention-list-empty">
        <div className="px-4 py-3 text-sm text-gray-500">No users found</div>
      </div>
    );
  }

  return (
    <div className="mention-list">
      {props.items.map((item, index) => (
        <button
          key={item.id}
          type="button"
          className={`mention-list-item ${index === selectedIndex ? 'selected' : ''}`}
          onClick={() => selectItem(index)}
        >
          <div className="flex items-center gap-3 px-4 py-2 text-left w-full hover:bg-gray-100 transition-colors">
            {/* Avatar */}
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-sm font-medium shrink-0 relative overflow-hidden">
              {item.avatarUrl ? (
                <Image
                  src={item.avatarUrl}
                  alt={item.label}
                  width={32}
                  height={32}
                  className="rounded-full object-cover"
                  unoptimized
                />
              ) : (
                item.label
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2)
              )}
            </div>
            {/* Name and email */}
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-900 truncate">{item.label}</div>
              <div className="text-xs text-gray-500 truncate">{item.email}</div>
            </div>
          </div>
        </button>
      ))}
      <style jsx>{`
        .mention-list {
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
          max-height: 320px;
          overflow-y: auto;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .mention-list-item {
          display: block;
          width: 100%;
          border: none;
          background: none;
          cursor: pointer;
          padding: 0;
        }

        .mention-list-item.selected,
        .mention-list-item:hover {
          background-color: #f3f4f6;
        }

        .mention-list-empty {
          padding: 8px;
          color: #6b7280;
          font-size: 14px;
        }
      `}</style>
    </div>
  );
});
MentionList.displayName = 'MentionList';

/**
 * Enhanced Mention extension with full popup implementation
 */
export const MentionExtension = Mention.extend({
  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-id'),
        renderHTML: (attributes) => {
          if (!attributes.id) {
            return {};
          }
          return {
            'data-id': attributes.id,
          };
        },
      },
      label: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-label'),
        renderHTML: (attributes) => {
          if (!attributes.label) {
            return {};
          }
          return {
            'data-label': attributes.label,
          };
        },
      },
    };
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'span',
      {
        ...HTMLAttributes,
        class: 'mention',
        'data-id': node.attrs.id,
        'data-label': node.attrs.label,
      },
      `@${node.attrs.label ?? node.attrs.id}`,
    ];
  },
});

/**
 * Create mention suggestion configuration with Tippy.js popup
 */
export function createMentionSuggestion(
  fetchMembers: (query: string) => Promise<MentionItem[]>
) {
  return {
    char: '@',
    allowSpaces: true,
    items: async ({ query }: { query: string }) => {
      try {
        const members = await fetchMembers(query);
        return members.slice(0, 10); // Limit to 10 results
      } catch (error) {
        console.error('Error fetching members for mention:', error);
        return [];
      }
    },
    render: () => {
      let component: ReactRenderer<MentionListRef> | null = null;
      let popup: TippyInstance[] | null = null;

      return {
        onStart: (props: SuggestionProps) => {
          component = new ReactRenderer(MentionList, {
            props,
            editor: props.editor,
          });

          if (!props.clientRect) {
            return;
          }

          popup = tippy('body', {
            getReferenceClientRect: props.clientRect,
            appendTo: () => document.body,
            content: component.element,
            showOnCreate: true,
            interactive: true,
            trigger: 'manual',
            placement: 'bottom-start',
            theme: 'mention-popup',
            maxWidth: 360,
            arrow: false,
            offset: [0, 8],
            zIndex: 9999,
          });
        },

        onUpdate(props: SuggestionProps) {
          component?.updateProps(props);

          if (!props.clientRect) {
            return;
          }

          popup?.[0]?.setProps({
            getReferenceClientRect: props.clientRect,
          });
        },

        onKeyDown(props: SuggestionProps) {
          if (props.event && props.event.key === 'Escape') {
            popup?.[0]?.hide();
            return true;
          }

          return component?.ref?.onKeyDown({ event: props.event! }) ?? false;
        },

        onExit() {
          popup?.[0]?.destroy();
          component?.destroy();
          popup = null;
          component = null;
        },
      };
    },
  };
}
