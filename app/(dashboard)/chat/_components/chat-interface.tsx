'use client';

/**
 * Chat Interface Component
 *
 * ChatGPT/Claude-style AI chat interface with:
 * - Full-screen chat area
 * - Fixed bottom input with model switcher
 * - History dialog for selecting previous chats
 * - Orb visualization for AI state
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Send,
  Bot,
  User,
  Loader2,
  Sparkles,
  MessageSquarePlus,
  Trash2,
  Brain,
  Copy,
  Check,
  AlertCircle,
  ChevronDown,
  History,
  Plus,
  Search,
  Users,
  FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { Orb, type AgentState } from '@/components/ui/orb';
import { ShimmeringText } from '@/components/ui/shimmering-text';

// ============================================================================
// Types
// ============================================================================

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: Date;
}

interface ChatSession {
  id: string;
  title: string | null;
  updatedAt: Date;
  _count?: { messages: number };
}

interface ProviderInfo {
  id: string;
  name: string;
  icon: string;
  models: string[];
  defaultModel: string;
}

interface ChatInterfaceProps {
  recentSessions?: ChatSession[];
}

// ============================================================================
// Markdown Renderer (Simple)
// ============================================================================

function renderMarkdown(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/^### (.*$)/gm, '<h4 class="font-semibold mt-3 mb-1">$1</h4>')
    .replace(/^## (.*$)/gm, '<h3 class="font-semibold text-lg mt-4 mb-2">$1</h3>')
    .replace(/^# (.*$)/gm, '<h2 class="font-bold text-xl mt-4 mb-2">$1</h2>')
    .replace(/^\- (.*$)/gm, '<li class="ml-4">$1</li>')
    .replace(/^\* (.*$)/gm, '<li class="ml-4">$1</li>')
    .replace(/^(\d+)\. (.*$)/gm, '<li class="ml-4">$2</li>')
    .replace(/`([^`]+)`/g, '<code class="bg-muted px-1 py-0.5 rounded text-sm font-mono">$1</code>')
    .replace(/\n/g, '<br />');
}

// ============================================================================
// Message Component
// ============================================================================

function ChatMessage({ message }: { message: Message }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const copyToClipboard = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={cn('group py-6', isUser ? '' : 'bg-muted/30')}>
      <div className="max-w-3xl mx-auto px-4 flex gap-4">
        {/* Avatar */}
        <div
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
            isUser
              ? 'bg-primary text-primary-foreground'
              : 'bg-gradient-to-br from-violet-500 to-purple-600 text-white'
          )}
        >
          {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
        </div>

        {/* Content */}
        <div className="flex-1 space-y-2 overflow-hidden">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">
              {isUser ? 'You' : 'AI Assistant'}
            </span>
          </div>

          <div
            className="prose prose-sm dark:prose-invert max-w-none text-foreground leading-relaxed"
            dangerouslySetInnerHTML={{
              __html: isUser ? message.content : renderMarkdown(message.content),
            }}
          />

          {/* Copy button for assistant messages */}
          {!isUser && (
            <div className="pt-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-muted-foreground"
                      onClick={copyToClipboard}
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-green-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Copy message</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Suggested Queries
// ============================================================================

const SUGGESTED_QUERIES = [
  {
    icon: Users,
    text: 'Show me all my patients',
    description: 'List all registered patients',
  },
  {
    icon: Search,
    text: 'Find patients with anxiety',
    description: 'Search by diagnosis',
  },
  {
    icon: FileText,
    text: 'Summarize recent consultations',
    description: 'Get overview of recent visits',
  },
  {
    icon: Brain,
    text: 'Which patients need follow-up?',
    description: 'Find pending follow-ups',
  },
];

// ============================================================================
// History Dialog
// ============================================================================

function HistoryDialog({
  open,
  onOpenChange,
  sessions,
  currentSessionId,
  onSelectSession,
  onDeleteSession,
  onNewChat,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onNewChat: () => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSessions = sessions.filter(
    (session) =>
      !searchQuery ||
      session.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[85vh] flex flex-col">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Chat History
          </DialogTitle>
          <DialogDescription>
            Select a conversation to continue or start a new one
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 flex-1 min-h-0">
          {/* Search */}
          <div className="relative shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* New Chat Button */}
          <Button onClick={onNewChat} className="w-full shrink-0" variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            New Chat
          </Button>

          {/* Sessions List */}
          <ScrollArea className="flex-1 -mx-2 px-2">
            <div className="space-y-1 pb-2">
              {filteredSessions.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  {searchQuery ? 'No conversations found' : 'No conversations yet'}
                </p>
              ) : (
                filteredSessions.map((session) => (
                  <div
                    key={session.id}
                    className={cn(
                      'flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-colors group',
                      currentSessionId === session.id
                        ? 'bg-primary/10 text-primary'
                        : 'hover:bg-muted'
                    )}
                    onClick={() => onSelectSession(session.id)}
                  >
                    <MessageSquarePlus className="h-4 w-4 shrink-0 opacity-50" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate text-sm">
                        {session.title || 'New chat'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(session.updatedAt), 'MMM d, h:mm a')}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 opacity-0 group-hover:opacity-100 shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSession(session.id);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function ChatInterface({ recentSessions = [] }: ChatInterfaceProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<ChatSession[]>(recentSessions);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Model selection state
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<string | null>(null);

  // Chat state
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const [agentState, setAgentState] = useState<AgentState>(null);

  // Fetch available providers on mount
  useEffect(() => {
    async function fetchProviders() {
      try {
        const response = await fetch('/api/settings/providers');
        if (response.ok) {
          const data = await response.json();
          setProviders(data.providers);
          if (data.preferences?.chatProvider) {
            setSelectedProvider(data.preferences.chatProvider);
            setSelectedModel(data.preferences.chatModel || null);
          }
        }
      } catch (error) {
        console.error('Failed to fetch providers:', error);
      }
    }
    fetchProviders();
  }, []);

  // Get current provider info
  const currentProvider = providers.find((p) => p.id === selectedProvider) || providers[0];
  const currentModelDisplay = selectedModel || currentProvider?.defaultModel || 'Auto';

  // Submit message
  const submitMessage = useCallback(
    async (content: string) => {
      if (!content.trim() || isSubmitting) return;

      setIsSubmitting(true);
      setInputValue('');
      setError(null);
      setAgentState('thinking');

      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: 'user',
        content: content.trim(),
        createdAt: new Date(),
      };

      const newMessages = [...messages, userMessage];
      setMessages(newMessages);

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
            sessionId: currentSessionId,
            provider: selectedProvider || undefined,
            model: selectedModel || undefined,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || errorData.error || `Request failed: ${response.status}`);
        }

        const sessionId = response.headers.get('X-Session-Id');
        if (sessionId && !currentSessionId) {
          setCurrentSessionId(sessionId);
          setSessions((prev) => [
            {
              id: sessionId,
              title: content.slice(0, 50),
              updatedAt: new Date(),
              _count: { messages: 1 },
            },
            ...prev.filter((s) => s.id !== sessionId),
          ]);
        }

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let assistantContent = '';
        const assistantId = crypto.randomUUID();

        if (reader) {
          setAgentState('talking');
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            assistantContent += chunk;

            setMessages([
              ...newMessages,
              {
                id: assistantId,
                role: 'assistant',
                content: assistantContent,
                createdAt: new Date(),
              },
            ]);
          }
        }
      } catch (err) {
        console.error('Submit error:', err);
        const errorObj = err instanceof Error ? err : new Error('Failed to send message');
        setError(errorObj);
        toast.error(errorObj.message);
        setMessages(messages);
      } finally {
        setIsSubmitting(false);
        setAgentState(null);
      }
    },
    [messages, currentSessionId, isSubmitting, selectedProvider, selectedModel]
  );

  // Scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);

  // Focus textarea on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // Start new chat
  const startNewChat = useCallback(() => {
    setCurrentSessionId(null);
    setMessages([]);
    setInputValue('');
    setHistoryOpen(false);
    textareaRef.current?.focus();
  }, []);

  // Load session
  const loadSession = useCallback(async (sessionId: string) => {
    try {
      const response = await fetch(`/api/chat?sessionId=${sessionId}`);
      if (!response.ok) throw new Error('Failed to load session');

      const data = await response.json();
      setCurrentSessionId(data.id);
      setMessages(
        data.messages.map((m: { id: string; role: string; content: string; createdAt: string }) => ({
          id: m.id,
          role: m.role as 'user' | 'assistant',
          content: m.content,
          createdAt: new Date(m.createdAt),
        }))
      );
      setHistoryOpen(false);
    } catch (err) {
      console.error('Error loading session:', err);
      toast.error('Failed to load conversation');
    }
  }, []);

  // Delete session
  const deleteSession = useCallback(
    async (sessionId: string) => {
      try {
        await fetch(`/api/chat?sessionId=${sessionId}`, { method: 'DELETE' });
        setSessions((prev) => prev.filter((s) => s.id !== sessionId));
        if (currentSessionId === sessionId) {
          startNewChat();
        }
        toast.success('Conversation deleted');
      } catch {
        toast.error('Failed to delete conversation');
      }
    },
    [currentSessionId, startNewChat]
  );

  // Handle keyboard shortcuts
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage(inputValue);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] relative">
      {/* Top Bar - Only History Button */}
      <div className="absolute top-2 right-4 z-10">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setHistoryOpen(true)}
                className="gap-2"
              >
                <History className="h-4 w-4" />
                <span className="hidden sm:inline">History</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>View chat history</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Messages Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center">
            {/* Orb Visualization */}
            <div className="relative mb-6">
              <div className="bg-muted relative h-24 w-24 rounded-full p-1 shadow-[inset_0_2px_8px_rgba(0,0,0,0.1)] dark:shadow-[inset_0_2px_8px_rgba(0,0,0,0.5)]">
                <div className="bg-background h-full w-full overflow-hidden rounded-full shadow-[inset_0_0_12px_rgba(0,0,0,0.05)] dark:shadow-[inset_0_0_12px_rgba(0,0,0,0.3)]">
                  <Orb
                    colors={['#8b5cf6', '#a78bfa']}
                    seed={1234}
                    agentState={agentState}
                  />
                </div>
              </div>
            </div>

            <h2 className="text-2xl font-semibold mb-2">How can I help you today?</h2>
            <p className="text-muted-foreground mb-8 max-w-md">
              I can search through your patient records, summarize consultations, and help you
              find insights from your practice data.
            </p>

            <div className="grid gap-3 sm:grid-cols-2 w-full max-w-xl">
              {SUGGESTED_QUERIES.map((query, index) => (
                <button
                  key={index}
                  onClick={() => submitMessage(query.text)}
                  disabled={isSubmitting}
                  className="flex items-start gap-3 p-4 rounded-xl border bg-card text-left hover:bg-muted/50 hover:border-primary/20 transition-all group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <query.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{query.text}</p>
                    <p className="text-xs text-muted-foreground">{query.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}

            {isSubmitting && (
              <div className="py-6 bg-muted/30">
                <div className="max-w-3xl mx-auto px-4 flex gap-4 items-center">
                  {/* Mini Orb */}
                  <div className="relative shrink-0">
                    <div className="bg-muted relative h-10 w-10 rounded-full p-0.5 shadow-[inset_0_1px_4px_rgba(0,0,0,0.1)] dark:shadow-[inset_0_1px_4px_rgba(0,0,0,0.5)]">
                      <div className="bg-background h-full w-full overflow-hidden rounded-full">
                        <Orb
                          colors={['#8b5cf6', '#a78bfa']}
                          seed={1234}
                          agentState={agentState}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShimmeringText
                      text={agentState === 'thinking' ? 'Thinking...' : 'Generating response...'}
                      className="text-sm font-medium"
                      duration={2}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div className="mx-4 mb-2 flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm max-w-3xl mx-auto">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{error.message}</span>
          <Button variant="ghost" size="sm" onClick={() => setError(null)}>
            Dismiss
          </Button>
        </div>
      )}

      {/* Fixed Bottom Input */}
      <div className="border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-3xl mx-auto p-4">
          <div className="relative flex items-end gap-2">
            {/* Model Selector */}
            {providers.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-10 gap-2 shrink-0">
                    <span className="text-sm">
                      {currentProvider?.icon || '⚡'} {currentModelDisplay}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  <DropdownMenuItem
                    onClick={() => {
                      setSelectedProvider(null);
                      setSelectedModel(null);
                    }}
                    className={cn(!selectedProvider && 'bg-accent')}
                  >
                    ⚡ Auto
                  </DropdownMenuItem>
                  {providers.map((p) => (
                    <DropdownMenuItem
                      key={p.id}
                      onClick={() => {
                        setSelectedProvider(p.id);
                        setSelectedModel(null);
                      }}
                      className={cn(selectedProvider === p.id && 'bg-accent')}
                    >
                      {p.icon} {p.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Input Field */}
            <div className="relative flex-1">
              <Textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about patients, consultations, or treatments..."
                className="min-h-[44px] max-h-32 resize-none pr-12 py-3"
                disabled={isSubmitting}
                rows={1}
              />
              <Button
                type="button"
                size="icon"
                disabled={!inputValue.trim() || isSubmitting}
                className="absolute right-2 bottom-1.5 h-8 w-8"
                onClick={() => submitMessage(inputValue)}
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-muted-foreground">
              Press Enter to send, Shift+Enter for new line
            </p>
            {messages.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={startNewChat}
                className="text-xs h-7"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                New Chat
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* History Dialog */}
      <HistoryDialog
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={loadSession}
        onDeleteSession={deleteSession}
        onNewChat={startNewChat}
      />
    </div>
  );
}
