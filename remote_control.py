"""
Claude Remote Control Interface

An HTTP server that allows remotely controlling Claude via REST API.
Supports both synchronous and streaming responses.

Usage:
    pip install -r requirements.txt
    export ANTHROPIC_API_KEY=your_key_here
    python remote_control.py

Endpoints:
    POST /query          - Send a prompt and get a response
    POST /query/stream   - Send a prompt and get a streaming response (SSE)
    GET  /health         - Health check
"""

import asyncio
import json
import os
from typing import AsyncIterator, Optional

import anthropic
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

app = FastAPI(title="Claude Remote Control", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

client = anthropic.AsyncAnthropic()

REMOTE_CONTROL_TOKEN = os.environ.get("REMOTE_CONTROL_TOKEN")


class QueryRequest(BaseModel):
    prompt: str
    system: Optional[str] = None
    model: str = "claude-opus-4-6"
    max_tokens: int = 4096


class QueryResponse(BaseModel):
    text: str
    model: str
    input_tokens: int
    output_tokens: int


def _verify_token(authorization: Optional[str]):
    """Verify bearer token if REMOTE_CONTROL_TOKEN is set."""
    if not REMOTE_CONTROL_TOKEN:
        return
    if authorization != f"Bearer {REMOTE_CONTROL_TOKEN}":
        raise HTTPException(status_code=401, detail="Unauthorized")


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/query", response_model=QueryResponse)
async def query(
    request: QueryRequest,
    authorization: Optional[str] = Header(None),
):
    """Send a prompt to Claude and get a complete response."""
    _verify_token(authorization)

    kwargs = dict(
        model=request.model,
        max_tokens=request.max_tokens,
        messages=[{"role": "user", "content": request.prompt}],
        thinking={"type": "adaptive"},
    )
    if request.system:
        kwargs["system"] = request.system

    response = await client.messages.create(**kwargs)

    text = next((b.text for b in response.content if b.type == "text"), "")
    return QueryResponse(
        text=text,
        model=response.model,
        input_tokens=response.usage.input_tokens,
        output_tokens=response.usage.output_tokens,
    )


@app.post("/query/stream")
async def query_stream(
    request: QueryRequest,
    authorization: Optional[str] = Header(None),
):
    """Send a prompt to Claude and get a streaming SSE response."""
    _verify_token(authorization)

    async def event_stream() -> AsyncIterator[str]:
        kwargs = dict(
            model=request.model,
            max_tokens=request.max_tokens,
            messages=[{"role": "user", "content": request.prompt}],
            thinking={"type": "adaptive"},
        )
        if request.system:
            kwargs["system"] = request.system

        async with client.messages.stream(**kwargs) as stream:
            async for text_chunk in stream.text_stream:
                data = json.dumps({"type": "text", "text": text_chunk})
                yield f"data: {data}\n\n"

            final = await stream.get_final_message()
            done_data = json.dumps({
                "type": "done",
                "input_tokens": final.usage.input_tokens,
                "output_tokens": final.usage.output_tokens,
            })
            yield f"data: {done_data}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


if __name__ == "__main__":
    import uvicorn

    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "8000"))
    uvicorn.run(app, host=host, port=port)
