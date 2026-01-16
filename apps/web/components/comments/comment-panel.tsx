'use client';

import { useState, useEffect } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/utils';

interface Comment {
  id: string;
  content: string;
  author_id: string;
  created_at: string;
  resolved: boolean;
  resolved_by?: string;
  resolved_at?: string;
  parent_id?: string;
  author: {
    full_name: string;
    avatar_url?: string;
  };
  replies?: Comment[];
  reactions?: Record<string, Array<{ userId: string; userName: string }>>;
}

interface CommentPanelProps {
  documentId: string;
  currentUserId: string;
  onClose?: () => void;
}

export function CommentPanel({ documentId, currentUserId, onClose }: CommentPanelProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchComments();

    // Poll for new comments every 5 seconds
    const interval = setInterval(fetchComments, 5000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId]);

  const fetchComments = async () => {
    try {
      const response = await fetch(`/api/documents/${documentId}/comments`);

      if (!response.ok) {
        throw new Error('Failed to fetch comments');
      }

      const data = await response.json();

      // Build comment tree (organize replies under parents)
      const commentMap = new Map<string, Comment>();
      const rootComments: Comment[] = [];

      data.comments.forEach((comment: Comment) => {
        commentMap.set(comment.id, { ...comment, replies: [] });
      });

      data.comments.forEach((comment: Comment) => {
        const commentWithReplies = commentMap.get(comment.id)!;

        if (comment.parent_id) {
          const parent = commentMap.get(comment.parent_id);
          if (parent) {
            parent.replies!.push(commentWithReplies);
          }
        } else {
          rootComments.push(commentWithReplies);
        }
      });

      setComments(rootComments);
    } catch (error) {
      console.error('Error fetching comments:', error);
    }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim() || submitting) return;

    setSubmitting(true);

    try {
      const response = await fetch(`/api/documents/${documentId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: newComment,
          position: null, // Can add position later for inline comments
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to post comment');
      }

      setNewComment('');
      await fetchComments();
    } catch (error) {
      console.error('Error posting comment:', error);
      alert('Failed to post comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReply = async (parentId: string) => {
    if (!replyContent.trim() || submitting) return;

    setSubmitting(true);

    try {
      const response = await fetch(`/api/documents/${documentId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: replyContent,
          parentId,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to post reply');
      }

      setReplyContent('');
      setReplyingTo(null);
      await fetchComments();
    } catch (error) {
      console.error('Error posting reply:', error);
      alert('Failed to post reply');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolve = async (commentId: string, resolved: boolean) => {
    try {
      const response = await fetch(`/api/documents/${documentId}/comments/${commentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolved: !resolved }),
      });

      if (!response.ok) {
        throw new Error('Failed to update comment');
      }

      await fetchComments();
    } catch (error) {
      console.error('Error updating comment:', error);
      alert('Failed to update comment');
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!confirm('Are you sure you want to delete this comment?')) {
      return;
    }

    try {
      const response = await fetch(`/api/documents/${documentId}/comments/${commentId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete comment');
      }

      await fetchComments();
    } catch (error) {
      console.error('Error deleting comment:', error);
      alert('Failed to delete comment');
    }
  };

  const handleReaction = async (commentId: string, reaction: string) => {
    try {
      const response = await fetch(`/api/comments/${commentId}/reactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reaction }),
      });

      if (!response.ok) {
        throw new Error('Failed to add reaction');
      }

      await fetchComments();
    } catch (error) {
      console.error('Error adding reaction:', error);
    }
  };

  const renderComment = (comment: Comment, isReply = false) => (
    <div key={comment.id} className={`${isReply ? 'ml-8 mt-2' : 'mb-4'}`}>
      <div className={`border rounded-lg p-3 ${comment.resolved ? 'bg-green-50 border-green-200' : 'bg-white'}`}>
        <div className="flex items-start gap-2">
          <Avatar
            src={comment.author.avatar_url}
            fallback={comment.author.full_name?.charAt(0) || 'U'}
            size="sm"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-medium text-sm">{comment.author.full_name}</span>
              <span className="text-xs text-gray-500">
                {formatDateTime(comment.created_at)}
              </span>
              {comment.resolved && (
                <Badge variant="success" className="text-xs">
                  Resolved
                </Badge>
              )}
            </div>
            <p className="text-sm text-gray-900 whitespace-pre-wrap">{comment.content}</p>

            {/* Reactions */}
            {comment.reactions && Object.keys(comment.reactions).length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {Object.entries(comment.reactions).map(([reaction, users]) => (
                  <button
                    key={reaction}
                    onClick={() => handleReaction(comment.id, reaction)}
                    className="px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded-full text-xs flex items-center gap-1 transition-colors"
                    title={users.map((u) => u.userName).join(', ')}
                  >
                    <span>{reaction}</span>
                    <span className="text-gray-600">{users.length}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2 mt-2">
              <button
                onClick={() => setReplyingTo(comment.id)}
                className="text-xs text-gray-600 hover:text-gray-900"
              >
                Reply
              </button>
              <button
                onClick={() => handleResolve(comment.id, comment.resolved)}
                className="text-xs text-gray-600 hover:text-gray-900"
              >
                {comment.resolved ? 'Unresolve' : 'Resolve'}
              </button>
              {comment.author_id === currentUserId && (
                <button
                  onClick={() => handleDelete(comment.id)}
                  className="text-xs text-red-600 hover:text-red-900"
                >
                  Delete
                </button>
              )}
              {/* Quick reactions */}
              <div className="flex items-center gap-1 ml-2">
                {['👍', '❤️', '🎉', '👀'].map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => handleReaction(comment.id, emoji)}
                    className="hover:scale-125 transition-transform text-base"
                    title={`React with ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Reply Form */}
        {replyingTo === comment.id && (
          <div className="mt-3 ml-8 border-t pt-3">
            <Textarea
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              placeholder="Write a reply..."
              rows={2}
              className="mb-2"
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => handleSubmitReply(comment.id)}
                loading={submitting}
              >
                <Send className="h-3 w-3 mr-1" />
                Reply
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setReplyingTo(null);
                  setReplyContent('');
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Replies */}
        {comment.replies && comment.replies.length > 0 && (
          <div className="mt-3 space-y-2">
            {comment.replies.map((reply) => renderComment(reply, true))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            Comments
          </h3>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 hover:bg-gray-100 rounded transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <p className="text-xs text-gray-500">
          {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
        </p>
      </div>

      {/* Comments List */}
      <div className="flex-1 overflow-y-auto p-4">
        {comments.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <MessageSquare className="h-12 w-12 mx-auto mb-2 text-gray-300" />
            <p className="text-sm">No comments yet</p>
            <p className="text-xs mt-1">Be the first to comment!</p>
          </div>
        ) : (
          <div>{comments.map((comment) => renderComment(comment))}</div>
        )}
      </div>

      {/* New Comment Form */}
      <div className="border-t p-4 bg-gray-50">
        <Textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Write a comment... Use @name to mention someone"
          rows={3}
          className="mb-2"
        />
        <Button
          onClick={handleSubmitComment}
          loading={submitting}
          disabled={!newComment.trim()}
          size="sm"
          className="w-full"
        >
          <Send className="h-3 w-3 mr-2" />
          Post Comment
        </Button>
      </div>
    </div>
  );
}
