"""Server-Sent Events helpers shared by all streaming endpoints."""

import itertools
import json
import logging

from fastapi.responses import StreamingResponse

logger = logging.getLogger(__name__)

_event_ids = itertools.count(1)

SSE_HEADERS = {
    "Cache-Control": "no-cache",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no",
}


def sse(event: str, data) -> str:
    """
    Format one SSE message. Strings are wrapped as {"content": ...}.
    No `retry:` field is sent: a reconnecting browser would start the whole
    (expensive) scan again, so clients close the stream on `done`/`scan_error`.
    """
    if isinstance(data, (dict, list)):
        payload = data
    elif isinstance(data, str):
        payload = {"content": data}
    else:
        payload = {"content": str(data)}
    try:
        body = json.dumps(payload, ensure_ascii=False, default=str)
    except Exception as e:  # pragma: no cover - default=str makes this very unlikely
        logger.error("SSE serialization failed for event '%s': %s", event, e)
        body = json.dumps({"content": f"Error in {event}: {str(e)[:100]}"})
    return f"id: {next(_event_ids)}\nevent: {event}\ndata: {body}\n\n"


def sse_response(generator) -> StreamingResponse:
    return StreamingResponse(generator, media_type="text/event-stream", headers=SSE_HEADERS)
