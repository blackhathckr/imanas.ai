'use client';

/**
 * AI Preferences Settings Component
 *
 * Configure default AI providers for chat, summary, and embeddings.
 */

import { useState, useEffect } from 'react';
import { Settings2, Loader2, Check, MessageSquare, FileText, Database } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

// ============================================================================
// Types
// ============================================================================

interface Preferences {
  chatProvider: string | null;
  chatModel: string | null;
  summaryProvider: string | null;
  summaryModel: string | null;
  embeddingProvider: string | null;
}

interface ProviderInfo {
  id: string;
  name: string;
  icon: string;
  models: string[];
}

const PROVIDERS: Record<string, ProviderInfo> = {
  mistral: {
    id: 'mistral',
    name: 'Mistral AI',
    icon: '🌀',
    models: ['mistral-large-latest', 'mistral-medium-latest', 'mistral-small-latest', 'open-mixtral-8x22b'],
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    icon: '🤖',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic',
    icon: '🧠',
    models: ['claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest', 'claude-3-opus-latest'],
  },
  google: {
    id: 'google',
    name: 'Google AI',
    icon: '✨',
    models: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-pro'],
  },
};

// ============================================================================
// Component
// ============================================================================

export function AIPreferencesSettings() {
  const [preferences, setPreferences] = useState<Preferences>({
    chatProvider: null,
    chatModel: null,
    summaryProvider: null,
    summaryModel: null,
    embeddingProvider: null,
  });
  const [configuredProviders, setConfiguredProviders] = useState<string[]>([]);
  const [embeddingProviders, setEmbeddingProviders] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchPreferences();
  }, []);

  const fetchPreferences = async () => {
    try {
      const response = await fetch('/api/settings/ai-preferences');
      if (response.ok) {
        const data = await response.json();
        setPreferences(data.preferences);
        setConfiguredProviders(data.configuredProviders);
        setEmbeddingProviders(data.embeddingProviders);
      }
    } catch (error) {
      console.error('Error fetching preferences:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const savePreferences = async () => {
    setIsSaving(true);
    try {
      const response = await fetch('/api/settings/ai-preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(preferences),
      });

      if (response.ok) {
        toast.success('AI preferences saved');
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to save preferences');
      }
    } catch (error) {
      toast.error('Failed to save preferences');
    } finally {
      setIsSaving(false);
    }
  };

  const updatePreference = (key: keyof Preferences, value: string | null) => {
    setPreferences(prev => ({
      ...prev,
      [key]: value === 'auto' ? null : value,
      // Clear model when provider changes
      ...(key === 'chatProvider' && { chatModel: null }),
      ...(key === 'summaryProvider' && { summaryModel: null }),
    }));
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (configuredProviders.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            AI Provider Defaults
          </CardTitle>
          <CardDescription>
            Configure which AI providers to use for different features
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <p className="text-muted-foreground">
              No API keys configured yet. Add an API key first to configure defaults.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings2 className="h-5 w-5" />
          AI Provider Defaults
        </CardTitle>
        <CardDescription>
          Choose which AI providers to use for different features. &quot;Auto&quot; will use the first available provider.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Chat/Assistant Provider */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
            <Label className="text-base font-medium">Chat / AI Assistant</Label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-sm text-muted-foreground">Provider</Label>
              <Select
                value={preferences.chatProvider || 'auto'}
                onValueChange={(v) => updatePreference('chatProvider', v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Auto" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">
                    <span className="flex items-center gap-2">
                      ⚡ Auto (First Available)
                    </span>
                  </SelectItem>
                  {configuredProviders.map((p) => (
                    <SelectItem key={p} value={p}>
                      <span className="flex items-center gap-2">
                        {PROVIDERS[p]?.icon} {PROVIDERS[p]?.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm text-muted-foreground">Model</Label>
              <Select
                value={preferences.chatModel || 'default'}
                onValueChange={(v) => updatePreference('chatModel', v === 'default' ? null : v)}
                disabled={!preferences.chatProvider}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Default" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default</SelectItem>
                  {preferences.chatProvider && PROVIDERS[preferences.chatProvider]?.models.map((m) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Summary Provider */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <Label className="text-base font-medium">Summary Generation</Label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-sm text-muted-foreground">Provider</Label>
              <Select
                value={preferences.summaryProvider || 'auto'}
                onValueChange={(v) => updatePreference('summaryProvider', v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Auto" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">
                    <span className="flex items-center gap-2">
                      ⚡ Auto (First Available)
                    </span>
                  </SelectItem>
                  {configuredProviders.map((p) => (
                    <SelectItem key={p} value={p}>
                      <span className="flex items-center gap-2">
                        {PROVIDERS[p]?.icon} {PROVIDERS[p]?.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm text-muted-foreground">Model</Label>
              <Select
                value={preferences.summaryModel || 'default'}
                onValueChange={(v) => updatePreference('summaryModel', v === 'default' ? null : v)}
                disabled={!preferences.summaryProvider}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Default" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default</SelectItem>
                  {preferences.summaryProvider && PROVIDERS[preferences.summaryProvider]?.models.map((m) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Embedding Provider */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-muted-foreground" />
            <Label className="text-base font-medium">Embeddings (Knowledge Base & RAG)</Label>
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm text-muted-foreground">Provider</Label>
            <Select
              value={preferences.embeddingProvider || 'auto'}
              onValueChange={(v) => updatePreference('embeddingProvider', v)}
            >
              <SelectTrigger className="sm:w-1/2">
                <SelectValue placeholder="Auto" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">
                  <span className="flex items-center gap-2">
                    ⚡ Auto (Mistral → OpenAI)
                  </span>
                </SelectItem>
                {embeddingProviders.map((p) => (
                  <SelectItem key={p} value={p}>
                    <span className="flex items-center gap-2">
                      {PROVIDERS[p]?.icon} {PROVIDERS[p]?.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-1">
              Only Mistral and OpenAI support embeddings. Mistral is recommended (free tier available).
            </p>
          </div>
        </div>

        {/* Configured Providers Info */}
        <div className="pt-4 border-t">
          <Label className="text-sm text-muted-foreground">Configured Providers</Label>
          <div className="flex flex-wrap gap-2 mt-2">
            {configuredProviders.map((p) => (
              <Badge key={p} variant="secondary" className="gap-1">
                {PROVIDERS[p]?.icon} {PROVIDERS[p]?.name}
                <Check className="h-3 w-3 text-green-500" />
              </Badge>
            ))}
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-4">
          <Button onClick={savePreferences} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Preferences'
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
