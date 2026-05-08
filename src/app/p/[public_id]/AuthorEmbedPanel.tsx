"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface Props {
  proofUserId: string;
  publicId: string;
  siteUrl: string;
  tierLabel: string;
  verifiedDate: string;
}

export function AuthorEmbedPanel({
  proofUserId,
  publicId,
  siteUrl,
  tierLabel,
  verifiedDate,
}: Props) {
  const [isAuthor, setIsAuthor] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data: { user } }) => {
        setIsAuthor(!!user && user.id === proofUserId);
      });
  }, [proofUserId]);

  if (!isAuthor) return null;

  const receiptUrl = `${siteUrl}/p/${publicId}`;
  const stampUrl = `${siteUrl}/stamps/${publicId}`;
  const altText = `${tierLabel} — Verified by Ink & Proof, ${verifiedDate}`;
  const snippet = `<a href="${receiptUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;text-decoration:none;"><img src="${stampUrl}" alt="${altText}" width="240" height="80" style="display:block;border:none;"></a>`;

  function copy() {
    navigator.clipboard.writeText(snippet).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }

  function copyUrl() {
    navigator.clipboard.writeText(receiptUrl).then(() => {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1500);
    });
  }

  const monoStack =
    "ui-monospace, 'Cascadia Code', 'Source Code Pro', Menlo, Consolas, monospace";

  return (
    <div
      style={{
        borderTop: "0.5px solid #DDD6C5",
        padding: "24px 28px",
        maxWidth: 560,
        margin: "0 auto",
      }}
    >
      {/* Section heading */}
      <div style={{ marginBottom: 14 }}>
        <span
          style={{
            fontSize: 11,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: "#6B6358",
          }}
        >
          Substack Embed
        </span>
      </div>

      {/* Instructional text */}
      <p
        style={{
          fontSize: 13,
          color: "#6B6358",
          lineHeight: 1.65,
          margin: "0 0 20px 0",
        }}
      >
        To add this stamp to your post: download the image and upload it to your
        Substack or blog as you would any photo, then link it to your receipt
        URL above. If your platform supports custom HTML, use the Copy HTML
        button instead.
      </p>

      {/* Stamp preview */}
      <div style={{ marginBottom: 16, textAlign: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/stamps/${publicId}`}
          alt={altText}
          width={240}
          height={80}
          style={{ display: "inline-block" }}
        />
      </div>

      {/* Receipt URL + Copy URL button */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginBottom: 12,
        }}
      >
        <span
          style={{
            fontFamily: monoStack,
            fontSize: 11,
            color: "#6B6358",
            flex: 1,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {receiptUrl}
        </span>
        <button
          onClick={copyUrl}
          style={{
            fontFamily: "inherit",
            fontSize: 11,
            padding: "4px 10px",
            border: "0.5px solid #B4AC9A",
            background: "transparent",
            color: copiedUrl ? "#1A1A1A" : "#6B6358",
            cursor: "pointer",
            letterSpacing: "0.06em",
            whiteSpace: "nowrap",
            flexShrink: 0,
            transition: "color 0.15s",
          }}
        >
          {copiedUrl ? "Copied" : "Copy receipt URL"}
        </button>
      </div>

      {/* Download Stamp (primary) + Copy HTML (secondary) */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <a
          href={`/stamps/${publicId}.png`}
          download="ink-and-proof-stamp.png"
          style={{
            fontFamily: "inherit",
            fontSize: 12,
            padding: "5px 14px",
            border: "0.5px solid #1A1A1A",
            background: "#1A1A1A",
            color: "#FAF8F3",
            cursor: "pointer",
            letterSpacing: "0.06em",
            textDecoration: "none",
            display: "inline-block",
          }}
        >
          Download Stamp
        </a>
        <button
          onClick={copy}
          style={{
            fontFamily: "inherit",
            fontSize: 12,
            padding: "5px 14px",
            border: copied ? "0.5px solid #1A1A1A" : "0.5px solid #B4AC9A",
            background: copied ? "#1A1A1A" : "transparent",
            color: copied ? "#FAF8F3" : "#4A453C",
            cursor: "pointer",
            letterSpacing: "0.06em",
            transition: "background 0.15s, color 0.15s, border-color 0.15s",
          }}
        >
          {copied ? "Copied!" : "Copy HTML"}
        </button>
      </div>

      {/* HTML snippet */}
      <div
        style={{
          backgroundColor: "#F5F0E8",
          border: "0.5px solid #EDE7D8",
          padding: "12px 14px",
          overflowX: "auto",
        }}
      >
        <code
          style={{
            fontFamily: monoStack,
            fontSize: 11,
            color: "#4A453C",
            whiteSpace: "pre",
            display: "block",
          }}
        >
          {snippet}
        </code>
      </div>
    </div>
  );
}
