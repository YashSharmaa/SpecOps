'use client';

import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Loader2, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar } from '@/components/ui/avatar';
import { formatDateTime } from '@/lib/utils';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface RequirementsChatProps {
  workspaceId: string;
  onComplete?: () => void;
}

export function RequirementsChat({ workspaceId, onComplete }: RequirementsChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true); // Start with loading=true while initializing
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Start session on mount
  useEffect(() => {
    console.log('[RequirementsChat] Component mounted, starting session');
    startSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startSession = async () => {
    console.log('[RequirementsChat] startSession called, workspaceId:', workspaceId);
    setLoading(true);
    try {
      console.log('[RequirementsChat] Fetching /api/ai/elicitation/start');
      const response = await fetch('/api/ai/elicitation/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // Include cookies for Clerk authentication
        body: JSON.stringify({
          workspaceId,
          sessionType: 'requirements',
        }),
      });

      console.log('[RequirementsChat] Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[RequirementsChat] API error:', response.status, errorText);
        throw new Error(`Failed to start session: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('[RequirementsChat] Session started successfully:', data);
      setSessionId(data.session.id);

      // Add AI's first message
      setMessages([
        {
          id: '1',
          role: 'assistant',
          content: data.message,
          created_at: new Date().toISOString(),
        },
      ]);
    } catch (error) {
      console.error('[RequirementsChat] Error starting session:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setInitError(`Failed to start AI session: ${errorMessage}`);
      alert(`Failed to start AI session: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || !sessionId || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/ai/elicitation/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // Include cookies for Clerk authentication
        body: JSON.stringify({
          sessionId,
          content: input,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const data = await response.json();

      // Add AI's response
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: data.message,
          created_at: new Date().toISOString(),
        },
      ]);
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    } finally {
      setLoading(false);
    }
  };

  const generateSRS = async () => {
    if (!sessionId) return;

    setGenerating(true);
    try {
      const response = await fetch('/api/ai/elicitation/generate-srs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate SRS');
      }

      await response.json(); // Consume the response

      // Call onComplete callback or redirect to workspace
      if (onComplete) {
        onComplete();
      } else {
        window.location.href = `/workspaces/${workspaceId}`;
      }
    } catch (error) {
      console.error('Error generating SRS:', error);
      alert('Failed to generate SRS');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-h-[800px]">
      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Initial Loading State */}
        {loading && messages.length === 0 && !initError && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600 mb-4" />
            <p className="text-sm text-gray-600">Starting AI Requirements Assistant...</p>
          </div>
        )}

        {/* Initialization Error */}
        {initError && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-800 font-medium">Failed to start AI session</p>
            <p className="text-xs text-red-600 mt-1">{initError}</p>
            <Button
              size="sm"
              variant="outline"
              className="mt-3"
              onClick={() => {
                setInitError(null);
                setLoading(true);
                startSession();
              }}
            >
              Try Again
            </Button>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex gap-3 ${
              message.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {message.role === 'assistant' && (
              <Avatar fallback="AI" size="sm" />
            )}
            <div
              className={`max-w-[70%] rounded-lg p-4 ${
                message.role === 'user'
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-900'
              }`}
            >
              {message.role === 'assistant' ? (
                <div className="text-sm prose prose-sm max-w-none prose-headings:text-gray-900 prose-p:text-gray-900 prose-strong:text-gray-900 prose-li:text-gray-900 prose-code:text-gray-900">
                  <ReactMarkdown>{message.content}</ReactMarkdown>
                </div>
              ) : (
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              )}
              <p
                className={`text-xs mt-2 ${
                  message.role === 'user' ? 'text-white/70' : 'text-gray-500'
                }`}
              >
                {formatDateTime(message.created_at)}
              </p>
            </div>
            {message.role === 'user' && (
              <Avatar fallback="You" size="sm" />
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 justify-start">
            <Avatar fallback="AI" size="sm" />
            <div className="bg-gray-100 rounded-lg p-4">
              <Loader2 className="h-5 w-5 animate-spin text-gray-600" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t p-4 bg-white">
        {messages.length >= 4 && (
          <div className="mb-4">
            <Button
              onClick={generateSRS}
              loading={generating}
              className="w-full"
              size="lg"
            >
              <FileText className="h-4 w-4 mr-2" />
              Generate Requirements Specification
            </Button>
          </div>
        )}

        <div className="flex gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your answer..."
            rows={3}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            disabled={loading}
          />
          <Button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            size="icon"
            className="h-[84px]"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
