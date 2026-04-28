#!/usr/bin/env python3
import json
import re
import sys
from html import unescape
from urllib.parse import urlparse
from urllib.request import Request, urlopen


def strip_tags(text: str) -> str:
    return re.sub(r"<[^>]*>", "", text or "").strip()


def clean(s: str) -> str:
    return re.sub(r"\s+", " ", unescape((s or "").strip()))


def extract_meta(html: str, key: str) -> str | None:
    pattern = re.compile(
        rf'<meta[^>]+(?:name|property)=["\']{re.escape(key)}["\'][^>]+content=["\']([^"\']+)["\']',
        re.IGNORECASE,
    )
    m = pattern.search(html)
    return clean(m.group(1)) if m else None


def parse_json_ld_block(raw: str):
    try:
        return json.loads(raw)
    except Exception:
        return None


def get_recipe_obj(obj):
    if isinstance(obj, list):
        for item in obj:
            got = get_recipe_obj(item)
            if got:
                return got
        return None

    if isinstance(obj, dict):
        if "@graph" in obj:
            got = get_recipe_obj(obj["@graph"])
            if got:
                return got

        t = obj.get("@type")
        if isinstance(t, list):
            if "Recipe" in t:
                return obj
        elif t == "Recipe":
            return obj

    return None


def normalize_author(author):
    if isinstance(author, str):
        return clean(author)
    if isinstance(author, list):
        names = []
        for item in author:
            n = normalize_author(item)
            if n:
                names.append(n)
        return ", ".join(names) if names else None
    if isinstance(author, dict):
        return clean(author.get("name", ""))
    return None


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Missing URL"}))
        sys.exit(1)

    url = sys.argv[1]
    req = Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; RecipeJournalBot/1.0; +https://localhost)"
        },
    )

    try:
        with urlopen(req, timeout=12) as resp:
            html = resp.read().decode("utf-8", errors="ignore")
    except Exception as exc:
        print(json.dumps({"error": f"Failed to fetch page: {exc}"}))
        sys.exit(2)

    title_match = re.search(r"<title[^>]*>(.*?)</title>", html, re.IGNORECASE | re.DOTALL)
    title = clean(strip_tags(title_match.group(1))) if title_match else None

    author = (
        extract_meta(html, "author")
        or extract_meta(html, "article:author")
        or extract_meta(html, "og:article:author")
    )

    scripts = re.findall(
        r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',
        html,
        flags=re.IGNORECASE | re.DOTALL,
    )

    recipe_data = None
    for script in scripts:
        parsed = parse_json_ld_block(script.strip())
        if parsed is None:
            continue
        recipe_obj = get_recipe_obj(parsed)
        if recipe_obj:
            recipe_data = recipe_obj
            break

    ingredients = []
    cook_time = None
    source = urlparse(url).netloc.replace("www.", "")

    page_text = clean(strip_tags(html.lower()))
    inappropriate_terms = [
        "porn",
        "xxx",
        "casino",
        "betting",
        "escort",
        "violence",
        "weapon",
        "drugs",
    ]
    flags = [term for term in inappropriate_terms if term in page_text]

    has_recipe_markers = (
        recipe_data is not None
        or "ingredients" in page_text
        or "instructions" in page_text
        or "directions" in page_text
    )

    if recipe_data:
        title = clean(recipe_data.get("name") or title or "")
        author = normalize_author(recipe_data.get("author")) or author
        cook_time = clean(recipe_data.get("totalTime") or recipe_data.get("cookTime") or "")
        raw_ingredients = recipe_data.get("recipeIngredient") or []
        if isinstance(raw_ingredients, list):
            ingredients = [clean(str(i)) for i in raw_ingredients if str(i).strip()]

    is_recipe = has_recipe_markers and (len(ingredients) >= 3 or recipe_data is not None)
    is_safe = len(flags) == 0

    result = {
        "title": title or None,
        "author": author or None,
        "cookTime": cook_time or None,
        "ingredients": ingredients,
        "source": source or None,
        "isRecipe": is_recipe,
        "isSafe": is_safe,
        "flags": flags,
    }
    print(json.dumps(result))


if __name__ == "__main__":
    main()
