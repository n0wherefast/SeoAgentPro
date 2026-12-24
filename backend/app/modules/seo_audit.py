"""
The single issue pipeline shared by quick scan, full scan and the advanced audit.

Every scan must call analyze_page(), so the same page always produces the same
issues and therefore the same SEO score, whichever scan was used.
"""

from typing import Dict, List, Tuple

from app.modules.graph_tools import analyze_security_pure
from app.modules.seo_detection_unified import detect_seo_issues_unified
from app.modules.seo_technical import run_technical_checks


def analyze_page(scraped: Dict, html: str, url: str) -> Tuple[List[Dict], Dict]:
    """
    Return (onpage_issues, technical).

    onpage_issues: on-page rules + security checks on the raw HTML (exposed keys, mixed content).
    technical: run_technical_checks() output; its "technical_errors" are the network-level issues.
    The full issue list for the score is technical["technical_errors"] + onpage_issues.
    """
    onpage = detect_seo_issues_unified(scraped)
    onpage.extend(analyze_security_pure(html, url))
    technical = run_technical_checks(scraped, url)
    return onpage, technical
