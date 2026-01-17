/**
 * Settings Page
 *
 * Redirects to practice settings as the default.
 */

import { redirect } from 'next/navigation';

export default function SettingsPage() {
  redirect('/settings/practice');
}
