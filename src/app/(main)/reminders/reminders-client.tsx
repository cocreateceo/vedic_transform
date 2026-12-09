"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { ReminderSettingsForm } from "@/components/features/reminders";
import { Card, CardContent } from "@/components/ui/card";
import { Bell, CheckCircle } from "lucide-react";

interface ReminderSettings {
  morningEnabled: boolean;
  morningTime: string;
  eveningEnabled: boolean;
  eveningTime: string;
  sandhyaEnabled: boolean;
  sandhyaMorningTime: string;
  sandhyaNoonTime: string;
  sandhyaEveningTime: string;
  streakWarningEnabled: boolean;
  streakWarningTime: string;
  dailyDigestEnabled: boolean;
  weeklyDigestEnabled: boolean;
  weeklyDigestDay: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  emailOptOut?: boolean;
  timezone: string;
}

interface RemindersPageClientProps {
  initialSettings: ReminderSettings;
}

export function RemindersPageClient({ initialSettings }: RemindersPageClientProps) {
  const [settings, setSettings] = useState(initialSettings);
  const [showSuccess, setShowSuccess] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const handleSave = async (newSettings: ReminderSettings) => {
    setSaveFailed(false);
    try {
      await apiFetch("/data/reminders", {
        method: "PUT",
        body: JSON.stringify(newSettings),
      });

      setSettings(newSettings);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Failed to save settings:", error);
      setSaveFailed(true);
      // Let the form keep its unsaved changes.
      throw error;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)]">Reminders</h1>
        <p className="text-sm sm:text-base text-gray-600 mt-1">
          Configure notifications to stay on track with your practice
        </p>
      </div>

      {/* Success Message */}
      {showSuccess && (
        <Card className="bg-green-50 border-green-200">
          <CardContent className="py-3 px-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <p className="text-sm text-green-700">Settings saved successfully!</p>
          </CardContent>
        </Card>
      )}

      {saveFailed && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          We couldn&apos;t save your settings. Your changes are still here; please try again.
        </div>
      )}

      {/* Info Card */}
      <Card className="bg-amber-50 border-amber-200">
        <CardContent className="py-4 px-4">
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-amber-800">
                Stay consistent with reminders
              </p>
              <p className="text-xs text-amber-700 mt-1">
                Research shows that consistent timing builds stronger habits.
                Set reminders that align with your natural routine for best results.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Settings Form */}
      <ReminderSettingsForm settings={settings} onSave={handleSave} />
    </div>
  );
}
