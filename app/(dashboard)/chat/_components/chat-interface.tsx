'use client';

/**
 * Chat Interface Component
 *
 * Professional AI chat interface using Vercel AI SDK useChat hook.
 * Features streaming responses, markdown rendering, and session management.
 */

import { useEffect, useRef, useState, useCallback } from 'react';
// Message type for chat interface
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: Date;
}
import {
  Send,
  Bot,
  User,
  Loader2,
  Sparkles,
  MessageSquarePlus,
  Trash2,
  Search,
  Brain,
  FileText,
  Users,
  Menu,
  Copy,
  Check,
  AlertCircle,
  ChevronDown,
  Settings2,
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardHeader } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

// ============================================================================
// Types
// ============================================================================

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
    // Bold
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    // Italic
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    // Headers
    .replace(/^### (.*$)/gm, '<h4 class="font-semibold mt-3 mb-1">$1</h4>')
    .replace(/^## (.*$)/gm, '<h3 class="font-semibold text-lg mt-4 mb-2">$1</h3>')
    .replace(/^# (.*$)/gm, '<h2 class="font-bold text-xl mt-4 mb-2">$1</h2>')
    // Lists
    .replace(/^\- (.*$)/gm, '<li class="ml-4">$1</li>')
    .replace(/^\* (.*$)/gm, '<li class="ml-4">$1</li>')
    .replace(/^(\d+)\. (.*$)/gm, '<li class="ml-4">$2</li>')
    // Code inline
    .replace(/`([^`]+)`/g, '<code class="bg-muted px-1 py-0.5 rounded text-sm font-mono">$1</code>')
    // Line breaks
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
    <div
      className={cn(
        'group flex gap-3 py-4 px-4 transition-colors',
        isUser ? 'bg-muted/30' : 'bg-background'
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
          isUser ? 'bg-primary text-primary-foreground' : 'bg-gradient-to-br from-violet-500 to-purple-600 text-white'
        )}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      {/* Content */}
      <div className="flex-1 space-y-2 overflow-hidden">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">
            {isUser ? 'You' : 'AI Assistant'}
          </span>
          <span className="text-xs text-muted-foreground">
            {format(new Date(message.createdAt || Date.now()), 'h:mm a')}
          </span>
        </div>

        <div
          className="prose prose-sm dark:prose-invert max-w-none text-foreground"
          dangerouslySetInnerHTML={{
            __html: isUser ? message.content : renderMarkdown(message.content),
          }}
        />
      </div>

      {/* Copy button */}
      {!isUser && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={copyToClipboard}
              >
                {copied ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Copy message</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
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
// Main Component
// ============================================================================

export function ChatInterface({ recentSessions = [] }: ChatInterfaceProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<ChatSession[]>(recentSessions);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Model selection state
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [modelSelectorOpen, setModelSelectorOpen] = useState(false);

  // Fetch available providers on mount
  useEffect(() => {
    async function fetchProviders() {
      try {
        const response = await fetch('/api/settings/providers');
        if (response.ok) {
          const data = await response.json();
          setProviders(data.providers);
          // Set default from preferences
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
  const currentProvider = providers.find(p => p.id === selectedProvider) || providers[0];
  const currentModelName = selectedModel || currentProvider?.defaultModel || 'Auto';

  // Chat state management
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<Error | null>(null);

  // Stop function for streaming
  const abortControllerRef = useRef<AbortController | null>(null);
  const stop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsSubmitting(false);
  }, []);

  // Submit message
  const submitMessage = useCallback(async (content: string) => {
    if (!content.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setInputValue('');
    setError(null);

    // Add user message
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
          messages: newMessages.map(m => ({ role: m.role, content: m.content })),
          sessionId: currentSessionId,
          provider: selectedProvider || undefined,
          model: selectedModel || undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || errorData.error || `Request failed: ${response.status}`);
      }

      // Get session ID from header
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

      // Stream the response
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let assistantContent = '';
      const assistantId = crypto.randomUUID();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          // Plain text stream - just append the chunk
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
      // Remove the user message on error
      setMessages(messages);
    } finally {
      setIsSubmitting(false);
    }
  }, [messages, setMessages, currentSessionId, isSubmitting, selectedProvider, selectedModel]);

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
    setSidebarOpen(false);
    textareaRef.current?.focus();
  }, [setMessages]);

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
      setSidebarOpen(false);
    } catch (err) {
      console.error('Error loading session:', err);
      toast.error('Failed to load conversation');
    }
  }, [setMessages]);

  // Delete session
  const deleteSession = useCallback(async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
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
  }, [currentSessionId, startNewChat]);

  // Handle suggested query click
  const handleSuggestedQuery = (query: string) => {
    submitMessage(query);
  };

  // Handle keyboard shortcuts
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage(inputValue);
    }
  };

  // Handle form submit
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMessage(inputValue);
  };

  const busyState = isSubmitting;

  // Session sidebar content
  const SessionList = () => (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b">
        <Button onClick={startNewChat} className="w-full" size="sm">
          <MessageSquarePlus className="h-4 w-4 mr-2" />
          New Chat
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No conversations yet
            </p>
          ) : (
            sessions.map((session) => (
              <button
                key={session.id}
                onClick={() => loadSession(session.id)}
                className={cn(
                  'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-sm transition-colors group',
                  currentSessionId === session.id
                    ? 'bg-primary/10 text-primary'
                    : 'hover:bg-muted'
                )}
              >
                <MessageSquarePlus className="h-4 w-4 shrink-0 opacity-50" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{session.title || 'New chat'}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(session.updatedAt), 'MMM d, h:mm a')}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 opacity-0 group-hover:opacity-100 shrink-0"
                  onClick={(e) => deleteSession(session.id, e)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </button>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );

  return (
    <div className="flex h-[calc(100vh-10rem)] gap-4">
      {/* Desktop Sidebar */}
      <Card className="hidden lg:flex w-72 flex-col">
        <SessionList />
      </Card>

      {/* Mobile Sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-80 p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Chat History</SheetTitle>
          </SheetHeader>
          <SessionList />
        </SheetContent>
      </Sheet>

      {/* Main Chat Area */}
      <Card className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <CardHeader className="flex-row items-center gap-3 py-3 px-4 border-b space-y-0">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-8 w-8"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-4 w-4" />
          </Button>

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white">
            <Sparkles className="h-5 w-5" />
          </div>

          <div className="flex-1">
            <h2 className="font-semibold">AI Assistant</h2>
            <p className="text-xs text-muted-foreground">
              Powered by RAG - Ask about your patients
            </p>
          </div>

          {/* Model Selector */}
          {providers.length > 0 && (
            <Popover open={modelSelectorOpen} onOpenChange={setModelSelectorOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <Settings2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {currentProvider?.icon} {currentModelName}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-72 p-3" align="end">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Provider</label>
                    <Select
                      value={selectedProvider || 'auto'}
                      onValueChange={(value) => {
                        setSelectedProvider(value === 'auto' ? null : value);
                        setSelectedModel(null);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Auto (First Available)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">
                          ⚡ Auto (First Available)
                        </SelectItem>
                        {providers.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.icon} {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedProvider && currentProvider && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Model</label>
                      <Select
                        value={selectedModel || 'default'}
                        onValueChange={(value) => {
                          setSelectedModel(value === 'default' ? null : value);
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Default" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="default">
                            Default ({currentProvider.defaultModel})
                          </SelectItem>
                          {currentProvider.models.map((m) => (
                            <SelectItem key={m} value={m}>
                              {m}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <p className="text-xs text-muted-foreground">
                    Set defaults in Settings → API Keys
                  </p>
                </div>
              </PopoverContent>
            </Popover>
          )}

          {messages.length > 0 && (
            <Button variant="outline" size="sm" onClick={startNewChat}>
              <MessageSquarePlus className="h-4 w-4 mr-2" />
              New Chat
            </Button>
          )}
        </CardHeader>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/10 to-purple-600/10 text-violet-600 mb-6">
                <Brain className="h-10 w-10" />
              </div>

              <h3 className="text-xl font-semibold mb-2">How can I help you today?</h3>
              <p className="text-muted-foreground mb-8 max-w-md">
                I can search through your patient records, summarize consultations,
                and help you find insights from your practice data.
              </p>

              <div className="grid gap-3 sm:grid-cols-2 w-full max-w-xl">
                {SUGGESTED_QUERIES.map((query, index) => (
                  <button
                    key={index}
                    onClick={() => handleSuggestedQuery(query.text)}
                    disabled={busyState}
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
            <div className="divide-y">
              {messages.map((message) => (
                <ChatMessage key={message.id} message={message} />
              ))}

              {busyState && (
                <div className="flex gap-3 py-4 px-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-sm">Searching your records...</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Error State */}
        {error && (
          <div className="mx-4 mb-2 flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error.message}</span>
            <Button variant="ghost" size="sm" onClick={() => setError(null)} className="ml-auto">
              Dismiss
            </Button>
          </div>
        )}

        {/* Input Area */}
        <div className="border-t p-4">
          <form onSubmit={handleFormSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about patients, consultations, or treatments..."
                className="min-h-[52px] max-h-32 resize-none pr-12"
                disabled={busyState}
                rows={1}
              />
              <Button
                type="submit"
                size="icon"
                disabled={!inputValue.trim() || busyState}
                className="absolute right-2 bottom-2 h-8 w-8"
              >
                {busyState ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </form>

          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-muted-foreground">
              Press Enter to send, Shift+Enter for new line
            </p>
            {busyState && (
              <Button variant="ghost" size="sm" onClick={stop} className="text-xs h-6">
                Stop generating
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
