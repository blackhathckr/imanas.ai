/**
 * API Keys Settings Page
 *
 * Manage API keys for AI providers.
 */

import { redirect } from 'next/navigation';

import { auth } from '@/lib/auth/auth-options';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { APIKeysManager } from '../_components/api-keys-manager';
import { AIPreferencesSettings } from '../_components/ai-preferences-settings';

export default async function APIKeysSettingsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (session.user.role !== 'PSYCHIATRIST') {
    redirect('/patient');
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">API Keys</h1>
        <p className="text-muted-foreground">
          Manage your AI provider API keys
        </p>
      </div>

      <APIKeysManager />

      <AIPreferencesSettings />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">How it works</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>
            <strong className="text-foreground">Your keys, your control.</strong>{' '}
            We use your own API keys to power the AI features. This means:
          </p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>No hidden costs - you pay directly to the provider</li>
            <li>Your data stays private - we never see your API usage</li>
            <li>Full flexibility - switch providers anytime</li>
          </ul>
          <p>
            <strong className="text-foreground">Getting API keys:</strong>
          </p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>
              <a href="https://console.mistral.ai/" target="_blank" rel="noopener" className="text-primary hover:underline">
                Mistral AI Console
              </a>
              {' '}- Free tier available
            </li>
            <li>
              <a href="https://platform.openai.com/" target="_blank" rel="noopener" className="text-primary hover:underline">
                OpenAI Platform
              </a>
            </li>
            <li>
              <a href="https://console.anthropic.com/" target="_blank" rel="noopener" className="text-primary hover:underline">
                Anthropic Console
              </a>
            </li>
            <li>
              <a href="https://aistudio.google.com/" target="_blank" rel="noopener" className="text-primary hover:underline">
                Google AI Studio
              </a>
              {' '}- Free tier available
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
