"use client";

import { useState } from "react";
import { ReportCard, CycleCertificates, type CycleView } from "@/components/features/reports";
import { FileText } from "lucide-react";
import { ShareButton } from "@/components/ui/share-button";

interface ReportsPageClientProps {
  hasJourney: boolean;
  currentDay: number;
  currentWeek: number;
  stats: {
    totalCheckins: number;
    totalKarma: number;
    currentStreak: number;
    badgesEarned: number;
    completionRate: number;
  };
  journeyStartDate: Date;
  userName: string;
  cycles: CycleView[];
}

export function ReportsPageClient({
  hasJourney,
  currentDay,
  currentWeek,
  stats,
  journeyStartDate,
  userName,
  cycles,
}: ReportsPageClientProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [csvFailed, setCsvFailed] = useState(false);

  const handleDownloadCSV = async () => {
    setIsGenerating(true);
    setCsvFailed(false);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
      const token = localStorage.getItem("vedic-token");
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch(`${API_URL}/data/reports?format=csv`, { headers });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `vedic-journey-report-${new Date().toISOString().split("T")[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      } else {
        setCsvFailed(true);
      }
    } catch (error) {
      console.error("Failed to download CSV:", error);
      setCsvFailed(true);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (!hasJourney) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="text-center py-12">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">No Journey Started</h2>
          <p className="text-gray-500 mt-2">
            Start your 48-day transformation journey to generate reports.
          </p>
        </div>
      </div>
    );
  }


  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Print-only stylesheet: when body has the printing-cert class, hide
          everything except elements inside .cert-print-area. Classic print
          pattern so the certificate's existing Tailwind classes render. */}
      <style>{`
        @media print {
          body.printing-cert * { visibility: hidden; }
          body.printing-cert .cert-print-area,
          body.printing-cert .cert-print-area * { visibility: visible; }
          body.printing-cert .cert-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)]">Reports</h1>
        <p className="text-sm sm:text-base text-gray-600 mt-1">
          Download and print your journey progress
        </p>
      </div>

      {/* Report Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Journey Report */}
        <div className="space-y-3">
          <ReportCard
            title="Journey Progress Report"
            type="journey"
            date={new Date()}
            stats={[
              { label: "Day", value: currentDay },
              { label: "Karma", value: stats.totalKarma },
              { label: "Streak", value: stats.currentStreak },
              { label: "Rate", value: `${stats.completionRate}%` },
            ]}
            onDownloadCSV={handleDownloadCSV}
            onPrint={handlePrint}
            isGenerating={isGenerating}
          />
          <ShareButton
            title="My Vedic Transformation Progress"
            text={`Day ${currentDay} of my 48-day Vedic transformation! ${stats.totalKarma} karma points, ${stats.currentStreak}-day streak, ${stats.completionRate}% completion rate.`}
            url={`/share?big=${encodeURIComponent(`Day ${currentDay}`)}&label=${encodeURIComponent("of 48 complete")}&sub=${encodeURIComponent(`${stats.totalKarma} karma · ${stats.currentStreak}-day streak`)}`}
            variant="outline"
            size="md"
            label="Share Progress"
          />
        </div>

        {/* Weekly Summary */}
        <div className="space-y-3">
          <ReportCard
            title={`Week ${currentWeek} Summary`}
            type="weekly"
            date={new Date()}
            stats={[
              { label: "Check-ins", value: stats.totalCheckins },
              { label: "Badges", value: stats.badgesEarned },
            ]}
            onDownloadCSV={handleDownloadCSV}
            isGenerating={isGenerating}
          />
          <ShareButton
            title={`Week ${currentWeek} Vedic Journey`}
            text={`Completed week ${currentWeek} of my Vedic journey! ${stats.totalCheckins} check-ins and ${stats.badgesEarned} badges earned.`}
            variant="outline"
            size="md"
            label="Share Progress"
          />
        </div>
      </div>

      {csvFailed && (
        <p role="alert" className="text-sm text-red-700">
          The CSV couldn&apos;t be downloaded. Check your connection and try again.
        </p>
      )}

      {/* Certificate + cycles — eligibility is the server's decision. */}
      <CycleCertificates cycles={cycles} userName={userName} totalKarma={stats.totalKarma} />
    </div>
  );
}
