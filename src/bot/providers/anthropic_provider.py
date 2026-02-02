import os
from typing import Optional

try:
    import anthropic  # type: ignore
except Exception:  # pragma: no cover - optional dep
    anthropic = None  # type: ignore


class AnthropicProvider:
    def __init__(self, model: Optional[str] = None):
        if anthropic is None:
            raise RuntimeError("anthropic SDK not installed")
        self.client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
        self.model = model or os.getenv("ANTHROPIC_MODEL", "claude-3-5-sonnet-20241022")

    def chat(self, system: str, user: str) -> str:
        msg = self.client.messages.create(
            model=self.model,
            max_tokens=700,
            temperature=0.1,
            system=system,
            messages=[{"role": "user", "content": user}],
        )
        # Concatenate text blocks
        out = []
        for blk in msg.content:
            if getattr(blk, "type", "") == "text":
                out.append(getattr(blk, "text", ""))
        return "".join(out)
