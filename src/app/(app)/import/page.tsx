export const dynamic = "force-dynamic";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Import from Google Docs — Ink & Proof",
};

export default function ImportPage() {
  return (
    <main className="max-w-xl mx-auto px-6 py-16">
      <h1 className="text-2xl font-semibold text-gray-900 mb-3">
        Import from Google Docs
      </h1>

      <p className="text-gray-500 text-sm leading-relaxed mb-4">
        The Ink &amp; Proof Chrome extension captures your Google Doc&apos;s granular
        revision history — every keystroke and deletion — and imports it here for
        authorship verification.
      </p>

      <ol className="text-sm text-gray-500 leading-relaxed space-y-2 list-decimal list-inside mb-8">
        <li>Open any Google Doc in Chrome.</li>
        <li>
          Click the <strong className="text-gray-700">Import to Ink &amp; Proof</strong>{" "}
          button in the Docs toolbar.
        </li>
        <li>
          The extension reads your doc&apos;s history and automatically completes
          the import on this page.
        </li>
      </ol>

      <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500 leading-relaxed">
        If you don&apos;t see the Import button in Google Docs, make sure the
        Ink &amp; Proof Chrome extension is installed and enabled.
      </div>
    </main>
  );
}
