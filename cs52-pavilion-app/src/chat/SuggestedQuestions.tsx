import { useState, useEffect } from "react";
import { useAction } from "convex/react";
import { api } from "../../convex/_generated/api";

// Vendor context matches the hardcoded vendor shown in VendorDetailPage.tsx
const VENDOR_CONTEXT = {
  vendorKey: "imperial-bag-paper",
  vendorName: "Imperial Bag & Paper Co LLC",
  description:
    "Imperial Bag & Paper Co LLC dba Imperial Dade is a leading distributor of foodservice packaging, janitorial supplies, and cleaning products, serving customers across North America. Specializes in supply chain solutions for foodservice, education, healthcare, and hospitality industries.",
  categories: [
    "paper",
    "food service supplies",
    "janitorial supplies",
    "medical housekeeping supplies",
    "food service products",
    "carpet cleaners",
  ],
};

export function SuggestedQuestionsChips({
  onSelect,
}: {
  onSelect: (question: string) => void;
}) {
  const [questions, setQuestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const getOrGenerate = useAction(
    api.functions.vendors.suggestQuestions.getOrGenerateSuggestedQuestions,
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getOrGenerate(VENDOR_CONTEXT)
      .then((qs) => {
        if (!cancelled) setQuestions(qs);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load suggestions.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (dismissed) return null;

  if (loading) {
    return (
      <div className="chat-suggestions chat-suggestions--loading">
        <span className="chat-suggestions-spinner" aria-hidden="true" />
        <span>Generating suggested questions…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="chat-suggestions chat-suggestions--error">
        <span>{error}</span>
        <button
          type="button"
          className="chat-suggestions-dismiss"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
        >
          ✕
        </button>
      </div>
    );
  }

  if (questions.length === 0) return null;

  return (
    <div className="chat-suggestions">
      <div className="chat-suggestions-label">
        <span>Suggested questions</span>
        <button
          type="button"
          className="chat-suggestions-dismiss"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss suggestions"
        >
          ✕
        </button>
      </div>
      <div className="chat-suggestions-chips">
        {questions.map((q) => (
          <button
            key={q}
            type="button"
            className="chat-suggestion-chip"
            onClick={() => {
              onSelect(q);
              setDismissed(true);
            }}
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
