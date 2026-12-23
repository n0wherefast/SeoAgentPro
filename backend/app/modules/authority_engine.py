from typing import Dict, Optional
from app.modules.competitor.ranking import compute_simple_scores, rank_competitor


def run_authority_engine(
    your_scan: Dict,
    competitor_scan: Optional[Dict] = None
) -> Dict:
    """
    Authority = segnali di affidabilità on-page (vedi ranking._authority_signals):
    senza dati sui backlink non è la "domain authority" dei tool SEO. Basato su:
    - compute_simple_scores (già definito in ranking.py)
    - se competitor presente, usa rank_competitor per confronto.

    Ritorna:
      {
        "your_authority": int,
        "competitor_authority": int | None,
        "ranking": {...} | None
      }
    """

    if competitor_scan:
        ranking = rank_competitor(your_scan, competitor_scan)
        my_auth = ranking.get("my_scores", {}).get("authority")
        comp_auth = ranking.get("comp_scores", {}).get("authority")

        return {
            "your_authority": my_auth,          # None when not measurable: never invent a value
            "competitor_authority": comp_auth,
            "ranking": ranking
        }

    # Nessun competitor: usiamo solo i tuoi score
    scores = compute_simple_scores(your_scan)
    your_authority = scores.get("authority")
    
    return {
        "your_authority": your_authority,
        "competitor_authority": None,
        "ranking": None
    }
