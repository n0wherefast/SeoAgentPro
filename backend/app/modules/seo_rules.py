"""
Single SEO scoring engine used by every scan mode (quick, full, advanced).

Score model:
  - every issue belongs to a category and carries a penalty;
  - each category starts at 100 and loses the sum of its penalties (min 0);
  - categories without issues count as 100, so a clean site scores 100;
  - performance uses the PageSpeed score as its base when available, and is left
    out of the average when there is neither a PageSpeed score nor a performance issue;
  - the final score is the weighted average of the category scores.
"""

from typing import Dict, List, Optional

CATEGORY_WEIGHTS: Dict[str, float] = {
    "technical": 0.30,
    "onpage": 0.20,
    "content": 0.20,
    "performance": 0.10,
    "security": 0.10,
    "social": 0.04,
    "structure": 0.03,
    "ux": 0.03,
}
OTHER_WEIGHT = 0.03

# Penalty used when an issue does not declare one
DEFAULT_PENALTY_BY_SEVERITY = {"error": 15, "warning": 8, "notice": 3}


def _category(issue: Dict) -> str:
    return str(issue.get("category") or "other").lower()


def _penalty(issue: Dict) -> int:
    penalty = issue.get("penalty")
    if isinstance(penalty, (int, float)):
        return max(0, int(penalty))
    return DEFAULT_PENALTY_BY_SEVERITY.get(issue.get("severity", "notice"), 3)


def compute_seo_score(errors: List[Dict], performance_score: Optional[float] = None) -> Dict:
    """
    Compute the SEO score for a list of issues.

    Returns a dict with:
      score / final_score  – final 0-100 score (same value, both keys kept for clients)
      category_breakdown   – score per category
      performance_score    – PageSpeed score used (or None)
      errors               – the issues
      errors_by_category   – issues grouped by category
      severity_summary     – count of issues by severity
    """
    errors = [e for e in (errors or []) if isinstance(e, dict)]

    penalties: Dict[str, int] = {}
    by_category: Dict[str, List[Dict]] = {}
    severity = {"error": 0, "warning": 0, "notice": 0}
    for issue in errors:
        cat = _category(issue)
        penalties[cat] = penalties.get(cat, 0) + _penalty(issue)
        by_category.setdefault(cat, []).append(issue)
        level = issue.get("severity", "notice")
        if level in severity:
            severity[level] += 1

    breakdown: Dict[str, int] = {}
    for cat in CATEGORY_WEIGHTS:
        if cat == "performance":
            if performance_score is None and "performance" not in penalties:
                continue
            base = performance_score if performance_score is not None else 100
            breakdown[cat] = max(0, int(round(base)) - penalties.get(cat, 0))
        else:
            breakdown[cat] = max(0, 100 - penalties.get(cat, 0))
    for cat, penalty in penalties.items():
        if cat not in breakdown and cat not in CATEGORY_WEIGHTS:
            breakdown[cat] = max(0, 100 - penalty)

    total = 0.0
    total_weight = 0.0
    for cat, value in breakdown.items():
        weight = CATEGORY_WEIGHTS.get(cat, OTHER_WEIGHT)
        total += value * weight
        total_weight += weight
    final = int(round(total / total_weight)) if total_weight else 100
    final = min(max(final, 0), 100)

    return {
        "score": final,
        "final_score": final,
        "category_breakdown": breakdown,
        "performance_score": performance_score,
        "errors": errors,
        "errors_by_category": by_category,
        "severity_summary": severity,
    }
