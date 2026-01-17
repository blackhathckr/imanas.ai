'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, RefreshCw, Edit, Loader2, ChevronDown, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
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

interface ProviderInfo {
  id: string;
  name: string;
  icon: string;
  models: string[];
  defaultModel: string;
}

interface SummaryActionsProps {
  consultationId: string;
  hasSummary: boolean;
  hasTranscript: boolean;
  hasNotes: boolean;
}

export function SummaryActions({
  consultationId,
  hasSummary,
  hasTranscript,
  hasNotes,
}: SummaryActionsProps) {
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
          if (data.preferences?.summaryProvider) {
            setSelectedProvider(data.preferences.summaryProvider);
            setSelectedModel(data.preferences.summaryModel || null);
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

  const canGenerate = hasTranscript || hasNotes;

  async function handleGenerate() {
    if (!canGenerate) return;

    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch(`/api/consultations/${consultationId}/summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedProvider || undefined,
          model: selectedModel || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate summary');
      }

      // Refresh the page to show the new summary
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate summary');
      console.error('Summary generation error:', err);
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleRegenerate() {
    if (!canGenerate) return;

    setIsGenerating(true);
    setError(null);

    try {
      // First delete the existing summary by regenerating
      const response = await fetch(`/api/consultations/${consultationId}/summary`, {
        method: 'DELETE',
      });

      if (!response.ok && response.status !== 404) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete existing summary');
      }

      // Then generate a new one
      const generateResponse = await fetch(`/api/consultations/${consultationId}/summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedProvider || undefined,
          model: selectedModel || undefined,
        }),
      });

      const data = await generateResponse.json();

      if (!generateResponse.ok) {
        throw new Error(data.error || 'Failed to regenerate summary');
      }

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to regenerate summary');
      console.error('Summary regeneration error:', err);
    } finally {
      setIsGenerating(false);
    }
  }

  // Model selector component
  const ModelSelector = () => (
    providers.length > 0 ? (
      <Popover open={modelSelectorOpen} onOpenChange={setModelSelectorOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="gap-1.5">
            <Settings2 className="h-3.5 w-3.5" />
            <span className="text-xs">
              {currentProvider?.icon} {currentModelName}
            </span>
            <ChevronDown className="h-3 w-3 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-3" align="end">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Provider</label>
              <Select
                value={selectedProvider || 'auto'}
                onValueChange={(value) => {
                  setSelectedProvider(value === 'auto' ? null : value);
                  setSelectedModel(null);
                }}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Auto" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">
                    ⚡ Auto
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
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Model</label>
                <Select
                  value={selectedModel || 'default'}
                  onValueChange={(value) => {
                    setSelectedModel(value === 'default' ? null : value);
                  }}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Default" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">
                      Default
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
          </div>
        </PopoverContent>
      </Popover>
    ) : null
  );

  if (!hasSummary) {
    return (
      <div className="flex flex-col items-center gap-3">
        {error && (
          <p className="text-sm text-red-500">{error}</p>
        )}
        <div className="flex items-center gap-2">
          <Button onClick={handleGenerate} disabled={isGenerating || !canGenerate}>
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Generate Summary
              </>
            )}
          </Button>
          <ModelSelector />
        </div>
        {!canGenerate && (
          <p className="text-xs text-muted-foreground">
            Record audio and transcribe first, or add notes.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}
      <div className="flex gap-2 flex-wrap">
        <Button variant="outline" size="sm">
          <Edit className="h-4 w-4 mr-2" />
          Edit Summary
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRegenerate}
          disabled={isGenerating}
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Regenerating...
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4 mr-2" />
              Regenerate
            </>
          )}
        </Button>
        <ModelSelector />
      </div>
    </div>
  );
}
