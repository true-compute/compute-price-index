# OpenAI-Compatible LLM Endpoint Benchmark

Zero-dependency Node.js script to measure **real TTFT (ms), throughput (tok/s), error/429 rate, and JSON tool_calls reliability** across cheap inference routes indexed on [offers.ninja/inference](https://offers.ninja/inference/).

```bash
# Example run with your own API keys:
node llm-benchmark.mjs --config endpoints.json --runs 3 --out results.json
```
