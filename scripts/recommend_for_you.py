#!/usr/bin/env python3
"""
Personalized recipe recommendations using lightweight ML.

Input JSON on stdin:
{
  "userHighSamples": [{ "ingredients": [str, ...], "weight": number }, ...],
  "candidates": [{ "id": str, "title": str, "url": str, "ingredients": [str,...], "avgRating": number, "reviewCount": number }, ...],
  "limit": number
}

Output JSON on stdout:6
{ "results": [{ ... , "score": number, "reason": string }], "error"?: string }
"""

from __future__ import annotations

import json
import math
import re
import sys
from typing import Any


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def tokens(ings: list[str]) -> list[str]:
    out: list[str] = []
    for x in ings:
        t = norm(x)
        if not t:
            continue
        out.append(t)
    return out


def jaccard(a: set[str], b: set[str]) -> float:
    if not a or not b:
        return 0.0
    inter = len(a & b)
    uni = len(a | b)
    return inter / uni if uni else 0.0


def main() -> None:
    raw = sys.stdin.read()
    if not raw.strip():
        print(json.dumps({"error": "empty stdin"}))
        sys.exit(1)

    payload = json.loads(raw)
    user_high = payload.get("userHighSamples") or []
    candidates = payload.get("candidates") or []
    limit = int(payload.get("limit") or 10)

    if not user_high or len(candidates) == 0:
        print(json.dumps({"results": []}))
        return

    # Prepare user profile docs and candidate docs.
    user_docs: list[str] = []
    user_weights: list[float] = []
    for s in user_high:
        ings = s.get("ingredients") or []
        w = float(s.get("weight") or 0.0)
        doc = " ".join(norm(x) for x in ings if norm(x))
        if not doc:
            continue
        user_docs.append(doc)
        user_weights.append(max(0.0, w))

    if not user_docs:
        print(json.dumps({"results": []}))
        return

    # Try TF-IDF + cosine similarity if sklearn is present; else fallback.
    try:
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.metrics.pairwise import cosine_similarity

        cand_docs: list[str] = []
        for c in candidates:
            ings = c.get("ingredients") or []
            cand_docs.append(" ".join(norm(x) for x in ings if norm(x)))

        vec = TfidfVectorizer(lowercase=True, token_pattern=r"(?u)\\b\\w\\w+\\b")
        X = vec.fit_transform(user_docs + cand_docs)
        user_X = X[: len(user_docs)]
        cand_X = X[len(user_docs) :]

        sim = cosine_similarity(cand_X, user_X)  # (cand x userDocs)

        weight_sum = sum(user_weights) or 1.0
        # Weighted mean similarity.
        scores: list[float] = []
        for i in range(sim.shape[0]):
            s = 0.0
            for j in range(sim.shape[1]):
                s += sim[i, j] * user_weights[j]
            scores.append(s / weight_sum)

    except Exception:
        # Fallback: Jaccard overlap between token sets.
        user_set = set()
        for s in user_high:
            for x in s.get("ingredients") or []:
                nx = norm(x)
                if nx:
                    user_set.add(nx)

        scores = []
        for c in candidates:
            cand_set = set()
            for x in c.get("ingredients") or []:
                nx = norm(x)
                if nx:
                    cand_set.add(nx)
            scores.append(jaccard(user_set, cand_set))

    results: list[dict[str, Any]] = []
    for idx, c in enumerate(candidates):
        avg_rating = float(c.get("avgRating") or 0.0)
        review_count = int(c.get("reviewCount") or 0)
        tfidf_sim = float(scores[idx]) if idx < len(scores) else 0.0

        # Normalize community confidence.
        pop_rating = avg_rating / 5.0 if avg_rating > 0 else 0.0
        pop_reviews = min(1.0, math.log1p(review_count) / math.log1p(120))

        score = 0.68 * tfidf_sim + 0.22 * pop_rating + 0.10 * pop_reviews

        ingredients_len = len(c.get("ingredients") or [])
        reason = f"Matches your ingredient tastes ({ingredients_len} pantry items) + strong ratings"

        results.append(
            {
                "id": c.get("id"),
                "title": c.get("title") or "",
                "url": c.get("url") or "",
                "score": round(score, 4),
                "avgRating": round(avg_rating, 2),
                "reviewCount": review_count,
                "semanticBoost": round(tfidf_sim, 4),
                "reason": reason,
            }
        )

    results.sort(key=lambda r: (-r["score"], -r["avgRating"], -r["reviewCount"]))
    print(json.dumps({"results": results[:limit]}))


if __name__ == "__main__":
    main()

