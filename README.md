# Open Compute Pricing Dataset (VPS, GPU Cloud, LLM APIs)

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25759225.svg)](https://doi.org/10.5281/zenodo.25759225)
[![License: CC BY 4.0](https://img.shields.io/badge/License-CC_BY_4.0-lightgrey.svg)](https://creativecommons.org/licenses/by/4.0/)

Auto-updated, affiliate-free structured dataset of verified cloud & AI infrastructure pricing, exported daily from **[offers.ninja](https://offers.ninja/)**.

- **Last updated:** `2026-12-31`
- **Coverage:** **229** providers · **1851** VPS plans · **304** in-stock dedicated servers (360 tracked) · **554** GPU routes · **540** deduplicated LLM API routes (759 regional variants) · **60** agent sandboxes · **88** verified free-credit programs
- **Interactive web index, TCO calculators & comparisons:** [https://offers.ninja](https://offers.ninja/)
- **Live JSON/CSV API:** [https://offers.ninja/data/manifest.json](https://offers.ninja/data/manifest.json)
- **Permanent academic DOI (CERN Zenodo):** [10.5281/zenodo.25759225](https://doi.org/10.5281/zenodo.25759225)
- **Kaggle mirror:** [Open Compute Price Index on Kaggle](https://www.kaggle.com/datasets/jan64346/open-compute-price-index-vps-gpu-and-llm-apis)
- **Methodology & verification rules:** [https://offers.ninja/methodology/](https://offers.ninja/methodology/)

## Key Market Numbers (2026-12-31)

- **Median VPS RAM cost:** $2.38/GB RAM/month
- **Cheapest verified VPS:** Khanwebhost 256 MB NAT FR ($0.44/mo)
- **Cheapest verified 4 GB RAM VPS:** Smokyhosts IDay vps.4 ($2.22/mo)
- **NVIDIA H100 hourly spread:** $1.99/hr to $6.98/hr (median $3.46/hr across 42 routes)

## Browse by Category

| Category | Directory | CSV | JSON | Web UI |
|---|---|---|---|---|
| **VPS Hosting** | [`vps/`](./vps/) | [`offers.csv`](./vps/offers.csv) | [`offers.json`](./vps/offers.json) | [offers.ninja/vps](https://offers.ninja/vps/) |
| **Dedicated & Bare Metal** | [`dedicated/`](./dedicated/) | [`offers.csv`](./dedicated/offers.csv) | [`offers.json`](./dedicated/offers.json) | [offers.ninja/dedicated](https://offers.ninja/dedicated/) |
| **Cloud GPU** | [`gpu/`](./gpu/) | [`offers.csv`](./gpu/offers.csv) | [`offers.json`](./gpu/offers.json) | [offers.ninja/gpu](https://offers.ninja/gpu/) |
| **LLM Inference APIs** | [`inference/`](./inference/) | [`offers.csv`](./inference/offers.csv) | [`offers.json`](./inference/offers.json) | [offers.ninja/inference](https://offers.ninja/inference/) |
| **Agent Sandboxes** | [`sandboxes/`](./sandboxes/) | [`offers.csv`](./sandboxes/offers.csv) | [`offers.json`](./sandboxes/offers.json) | [offers.ninja/sandboxes](https://offers.ninja/sandboxes/) |
| **AI Coding Plans** | [`coding-plans/`](./coding-plans/) | [`offers.csv`](./coding-plans/offers.csv) | [`offers.json`](./coding-plans/offers.json) | [offers.ninja/coding-plans](https://offers.ninja/coding-plans/) |
| **Free Credits & Tiers** | [`free-credits/`](./free-credits/) | [`offers.csv`](./free-credits/offers.csv) | [`offers.json`](./free-credits/offers.json) | [offers.ninja/free-credits](https://offers.ninja/free-credits/) |
| **Providers Directory** | [`providers/`](./providers/) | [`providers.csv`](./providers/providers.csv) | [`providers.json`](./providers/providers.json) | [offers.ninja/rating](https://offers.ninja/rating/) |

## Quick Usage

```bash
# Fetch live summary stats
curl -sL https://offers.ninja/vps/price-index.json | jq .

# Or download the CSV directly from this repo
curl -sLO https://raw.githubusercontent.com/true-compute/compute-price-index/main/vps/offers.csv
```

## Citation & License

This dataset snapshot is published under **CC-BY-4.0**. Please cite **offers.ninja** (https://offers.ninja/) and the linked official provider pricing page.
Provider names, trademarks, and live pricing belong to their respective owners and may change at any time. `null` always means *not published* — never zero, free, or unlimited.
