'use client';

/**
 * API Keys Manager Component
 *
 * Manage AI provider API keys with test functionality.
 */

import { useState, useEffect } from 'react';
import {
  Key,
  Check,
  X,
  Loader2,
  Eye,
  EyeOff,
  Trash2,
  Plus,
  Sparkles,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

// ============================================================================
// Types
// ============================================================================

interface APIKeyConfig {
  id: string;
  provider: string;
  model: string | null;
  isActive: boolean;
  lastUsedAt: string | null;
  lastTestedAt: string | null;
  createdAt: string;
}

interface Provider {
  id: string;
  name: string;
  icon: string;
  color: string;
  placeholder: string;
  models: string[];
  defaultModel: string;
}

// ============================================================================
// Provider Configurations
// ============================================================================

const PROVIDERS: Provider[] = [
  {
    id: 'mistral',
    name: 'Mistral AI',
    icon: '🌀',
    color: 'bg-orange-500',
    placeholder: 'your-mistral-api-key',
    models: ['mistral-large-latest', 'mistral-medium-latest', 'mistral-small-latest', 'open-mixtral-8x22b'],
    defaultModel: 'mistral-small-latest',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    icon: '🤖',
    color: 'bg-emerald-500',
    placeholder: 'sk-...',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
    defaultModel: 'gpt-4o-mini',
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    icon: '🧠',
    color: 'bg-amber-600',
    placeholder: 'sk-ant-...',
    models: ['claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest', 'claude-3-opus-latest'],
    defaultModel: 'claude-3-5-haiku-latest',
  },
  {
    id: 'google',
    name: 'Google AI',
    icon: '✨',
    color: 'bg-blue-500',
    placeholder: 'your-google-api-key',
    models: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-pro'],
    defaultModel: 'gemini-1.5-flash',
  },
];

// ============================================================================
// Component
// ============================================================================

export function APIKeysManager() {
  const [apiKeys, setApiKeys] = useState<APIKeyConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  // Add key form state
  const [selectedProvider, setSelectedProvider] = useState<string>('mistral');
  const [apiKey, setApiKey] = useState('');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);

  // Fetch existing API keys
  useEffect(() => {
    fetchApiKeys();
  }, []);

  const fetchApiKeys = async () => {
    try {
      const response = await fetch('/api/settings/api-keys');
      if (response.ok) {
        const data = await response.json();
        setApiKeys(data.keys || []);
      }
    } catch (error) {
      console.error('Error fetching API keys:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const testApiKey = async () => {
    if (!apiKey.trim()) return;

    setIsTesting(true);
    setTestResult(null);

    try {
      const response = await fetch('/api/settings/api-keys/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedProvider,
          apiKey: apiKey,
        }),
      });

      if (response.ok) {
        setTestResult('success');
        toast.success('API key is valid!');
      } else {
        setTestResult('error');
        const data = await response.json();
        toast.error(data.error || 'Invalid API key');
      }
    } catch (error) {
      setTestResult('error');
      toast.error('Failed to test API key');
    } finally {
      setIsTesting(false);
    }
  };

  const saveApiKey = async () => {
    if (!apiKey.trim()) return;

    setIsSaving(true);

    try {
      const response = await fetch('/api/settings/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedProvider,
          apiKey: apiKey,
          model: selectedModel || undefined,
        }),
      });

      if (response.ok) {
        toast.success('API key saved successfully');
        setAddDialogOpen(false);
        setApiKey('');
        setTestResult(null);
        fetchApiKeys();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to save API key');
      }
    } catch (error) {
      toast.error('Failed to save API key');
    } finally {
      setIsSaving(false);
    }
  };

  const deleteApiKey = async (id: string) => {
    try {
      const response = await fetch(`/api/settings/api-keys?id=${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('API key deleted');
        fetchApiKeys();
      } else {
        toast.error('Failed to delete API key');
      }
    } catch (error) {
      toast.error('Failed to delete API key');
    }
  };

  const setActiveKey = async (id: string) => {
    try {
      const response = await fetch('/api/settings/api-keys', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isActive: true }),
      });

      if (response.ok) {
        toast.success('Default provider updated');
        fetchApiKeys();
      }
    } catch (error) {
      toast.error('Failed to update');
    }
  };

  const getProvider = (id: string) => PROVIDERS.find((p) => p.id === id);
  const currentProvider = getProvider(selectedProvider);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            AI Provider API Keys
          </CardTitle>
          <CardDescription>
            Add your API keys to enable the AI assistant
          </CardDescription>
        </div>

        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Key
            </Button>
          </DialogTrigger>

          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add API Key</DialogTitle>
              <DialogDescription>
                Add an API key from your AI provider
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {/* Provider Selection */}
              <div className="space-y-2">
                <Label>Provider</Label>
                <div className="grid grid-cols-2 gap-2">
                  {PROVIDERS.map((provider) => (
                    <button
                      key={provider.id}
                      onClick={() => {
                        setSelectedProvider(provider.id);
                        setSelectedModel(provider.defaultModel);
                        setTestResult(null);
                      }}
                      className={cn(
                        'flex items-center gap-2 p-3 rounded-lg border text-left transition-all',
                        selectedProvider === provider.id
                          ? 'border-primary bg-primary/5'
                          : 'hover:bg-muted'
                      )}
                    >
                      <span className="text-xl">{provider.icon}</span>
                      <span className="font-medium text-sm">{provider.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* API Key Input */}
              <div className="space-y-2">
                <Label>API Key</Label>
                <div className="flex gap-2">
                  <Input
                    type="password"
                    placeholder={currentProvider?.placeholder}
                    value={apiKey}
                    onChange={(e) => {
                      setApiKey(e.target.value);
                      setTestResult(null);
                    }}
                  />
                  <Button
                    variant="outline"
                    onClick={testApiKey}
                    disabled={!apiKey.trim() || isTesting}
                  >
                    {isTesting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : testResult === 'success' ? (
                      <Check className="h-4 w-4 text-green-500" />
                    ) : testResult === 'error' ? (
                      <X className="h-4 w-4 text-red-500" />
                    ) : (
                      'Test'
                    )}
                  </Button>
                </div>
              </div>

              {/* Model Selection */}
              <div className="space-y-2">
                <Label>Default Model</Label>
                <Select
                  value={selectedModel || currentProvider?.defaultModel}
                  onValueChange={setSelectedModel}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select model" />
                  </SelectTrigger>
                  <SelectContent>
                    {currentProvider?.models.map((model) => (
                      <SelectItem key={model} value={model}>
                        {model}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={saveApiKey} disabled={!apiKey.trim() || isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Key'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : apiKeys.length === 0 ? (
          <div className="text-center py-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted mx-auto mb-4">
              <Key className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="font-medium">No API keys configured</p>
            <p className="text-sm text-muted-foreground mt-1">
              Add an API key to start using the AI assistant
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {apiKeys.map((key) => {
              const provider = getProvider(key.provider);
              return (
                <div
                  key={key.id}
                  className={cn(
                    'flex items-center justify-between p-4 rounded-lg border',
                    key.isActive && 'border-primary bg-primary/5'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg', provider?.color || 'bg-muted')}>
                      <span className="text-lg">{provider?.icon || '🔑'}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{provider?.name || key.provider}</p>
                        {key.isActive && (
                          <Badge variant="default" className="text-xs">
                            <Zap className="h-3 w-3 mr-1" />
                            Active
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {key.model || 'Default model'}
                        {key.lastUsedAt && (
                          <> • Last used {new Date(key.lastUsedAt).toLocaleDateString()}</>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!key.isActive && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveKey(key.id)}
                      >
                        Set Active
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => deleteApiKey(key.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Provider Info */}
        <div className="mt-6 p-4 rounded-lg bg-muted/50">
          <p className="text-sm font-medium mb-2">Supported Providers</p>
          <div className="flex flex-wrap gap-2">
            {PROVIDERS.map((provider) => (
              <Badge key={provider.id} variant="secondary" className="gap-1">
                <span>{provider.icon}</span>
                {provider.name}
              </Badge>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            Your API keys are encrypted and stored securely. We never share your keys.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
