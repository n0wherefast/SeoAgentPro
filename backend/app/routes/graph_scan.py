"""
Advanced SEO audit (graph-scan).
POST /agent-scan         → full result as JSON
GET  /agent-scan/stream  → same workflow streamed via SSE
"""

import asyncio

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field, field_validator

from app.modules.graph_agent import GraphAuditOrchestrator
from app.utils.sse import sse_response
from app.utils.validators import validate_url

router = APIRouter()

MAX_COMPETITORS = 5


class GraphScanRequest(BaseModel):
    url: str
    competitor_count: int = Field(default=3, ge=0, le=MAX_COMPETITORS)
    focus: str = Field(default="general", max_length=100)

    @field_validator("url")
    @classmethod
    def validate_scan_url(cls, v: str) -> str:
        return validate_url(v)


@router.post("/agent-scan")
async def agent_scan(data: GraphScanRequest):
    """Run the advanced audit and return the complete result."""
    orchestrator = GraphAuditOrchestrator()
    try:
        state = await asyncio.to_thread(
            orchestrator.run_audit,
            url=data.url,
            competitor_count=data.competitor_count,
            focus=data.focus,
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Graph audit failed: {e}")

    return {
        "url": state.get("url"),
        "seo_score": state.get("seo_score"),
        "seo_score_details": state.get("seo_score_details"),
        "seo_data": state.get("seo_data"),
        "sitemap_analysis": state.get("sitemap_analysis"),
        "issues": state.get("issues"),
        "fixes": state.get("fixes"),
        "competitors": state.get("competitors"),
        "report": state.get("final_report_md"),
        "scan_id": state.get("scan_id"),
    }


@router.get("/agent-scan/stream")
def agent_scan_stream(
    url: str,
    competitor_count: int = Query(default=3, ge=0, le=MAX_COMPETITORS),
    focus: str = Query(default="general", max_length=100),
):
    # Sync endpoint: Starlette iterates this sync generator in a threadpool,
    # so the blocking work inside the orchestrator does not stall the event loop.
    try:
        url = validate_url(url)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    orchestrator = GraphAuditOrchestrator()
    return sse_response(
        orchestrator.run_audit_stream(url=url, competitor_count=competitor_count, focus=focus)
    )
