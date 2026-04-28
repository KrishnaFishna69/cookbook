#!/usr/bin/env python3
"""
Pantry match: score recipes by ingredient overlap (fuzzy) + TF–IDF similarity + popularity.
Reads JSON on stdin, writes JSON on stdout.
Optional deps: rapidfuzz, scikit-learn (see requirements-pantry.txt).
"""
from __future__ import annotations

import json
import math
import re
import sys
from typing import Any


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9\s]+", " ", (s or "").lower()).strip()


def token_set(s: str) -> set[str]:
    return {t for t in norm(s).split() if len(t) > 1}


try:
    from rapidfuzz import fuzz as rf_fuzz

    def fuzzy_match(user_phrase: str, recipe_line: str, threshold: int = 78) -> bool:
        u, r = norm(user_phrase), norm(recipe_line)
        if not u or not r:
            return False
        if u in r or r in u:
            return True
        return rf_fuzz.partial_ratio(u, r) >= threshold or rf_fuzz.token_sort_ratio(u, r) >= threshold

except ImportError:
    from difflib import SequenceMatcher

    def fuzzy_match(user_phrase: str, recipe_line: str, threshold: float = 0.68) -> bool:
        u, r = norm(user_phrase), norm(recipe_line)
        if not u or not r:
            return False
        if u in r or r in u:
            return True
        return SequenceMatcher(None, u, r).ratio() >= threshold


def count_matches(user_items: list[str], recipe_ingredients: list[str]) -> tuple[int, int, list[str]]:
    matched = 0
    missing: list[str] = []
    for line in recipe_ingredients:
        line_n = norm(line)
        if not line_n:
            continue
        ok = any(fuzzy_match(u, line) for u in user_items if u)
        if ok:
            matched += 1
        else:
            missing.append(line)
    total = len([x for x in recipe_ingredients if norm(x)])
    return matched, total, missing


def tfidf_similarity(user_blob: str, recipe_blob: str) -> float:
    try:
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.metrics.pairwise import cosine_similarity
    except ImportError:
        ut = token_set(user_blob)
        rt = token_set(recipe_blob)
        if not ut or not rt:
            return 0.0
        inter = len(ut & rt)
        union = len(ut | rt)
        return inter / union if union else 0.0

    vec = TfidfVectorizer(lowercase=True, token_pattern=r"(?u)\b\w\w+\b")
    try:
        m = vec.fit_transform([user_blob, recipe_blob])
        sim = cosine_similarity(m[0:1], m[1:2])[0][0]
        return float(max(0.0, min(1.0, sim)))
    except ValueError:
        return 0.0


def main() -> None:
    raw = sys.stdin.read()
    if not raw.strip():
        print(json.dumps({"error": "empty stdin"}))
        sys.exit(1)
    data = json.loads(raw)

    user_raw: list[str] = data.get("ingredients") or []
    user_items = [norm(x) for x in user_raw if isinstance(x, str) and norm(x)]
    recipes: list[dict[str, Any]] = data.get("recipes") or []

    if not user_items:
        print(json.dumps({"results": []}))
        return

    user_blob = " ".join(user_items)

    rows: list[dict[str, Any]] = []
    for r in recipes:
        rid = r.get("id")
        title = r.get("title") or ""
        url = r.get("url") or ""
        ing = r.get("ingredients")
        if not isinstance(ing, list):
            ing = []
        ing = [str(x) for x in ing]

        avg_rating = float(r.get("avgRating") or 0)
        review_count = int(r.get("reviewCount") or 0)

        matched, total, missing = count_matches(user_items, ing)
        if total == 0:
            continue

        coverage = matched / total
        # Match score /10: full pantry coverage, gentle curve so missing 1–2 hurts slightly
        match_score = 10.0 * coverage
        if coverage >= 0.999:
            match_score = 10.0
        elif coverage >= 0.85:
            match_score = min(10.0, match_score + 0.5)

        recipe_blob = " ".join(norm(x) for x in ing)
        semantic = tfidf_similarity(user_blob, recipe_blob)

        pop_rating = avg_rating / 5.0 if avg_rating > 0 else 0.0
        pop_reviews = min(1.0, math.log1p(review_count) / math.log1p(80))

        # Final ordering: ingredient fit first, then ratings/reviews, then semantic tie-breaker
        rank = (
            0.52 * (match_score / 10.0)
            + 0.22 * pop_rating
            + 0.18 * pop_reviews
            + 0.08 * semantic
        )

        rows.append(
            {
                "id": rid,
                "title": title,
                "url": url,
                "matchScore": round(match_score, 1),
                "matchedCount": matched,
                "totalIngredients": total,
                "missingIngredients": missing[:12],
                "coverage": round(coverage, 3),
                "avgRating": round(avg_rating, 2),
                "reviewCount": review_count,
                "semanticBoost": round(semantic, 3),
                "rankScore": round(rank, 4),
            }
        )

    rows.sort(key=lambda x: (-x["rankScore"], -x["matchScore"], -x["avgRating"], -x["reviewCount"]))
    print(json.dumps({"results": rows[:40]}))


if __name__ == "__main__":
    main()
