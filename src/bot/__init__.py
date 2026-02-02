"""ai-code-review-bot bot package.

This package contains the bot helpers used by the server. The module
is intentionally lightweight; concrete functionality lives in
`bot.github_client`, `bot.analyzer` and `bot.providers`.
"""

__all__ = ["github_client", "analyzer", "providers"]
