#!/usr/bin/env bash
# Downloads fresh source data into tools/cache. Then run the build_* scripts (npm run data does it all).
# eSIM prices (tools/esim.json) and 2024 exchange rates (tools/fx.txt) are updated by hand from the pages named in README.
set -e
cd "$(dirname "$0")"; mkdir -p cache/dest; cd cache
G=https://raw.githubusercontent.com
curl -sf -o passports.json $G/travel-requirements/entry-requirements/main/passports.json
curl -sf -o exchange-rates.json $G/travel-requirements/entry-requirements/main/exchange-rates.json
for s in $(python3 -c "import json;print(' '.join(p['slug'] for p in json.load(open('passports.json'))['passports']))"); do curl -sf -o dest/$s.json $G/travel-requirements/entry-requirements/main/destinations/$s.json; done
curl -sf -o tidy_main.csv $G/imorte/passport-index-data/main/passport-index-tidy-iso2.csv
curl -sf -o ppp-gdp.csv $G/datasets/ppp/main/data/ppp-gdp.csv
curl -sf -o population.csv $G/datasets/population/main/data/population.csv
for f in ne_10m_admin_0_countries ne_10m_admin_0_countries_ukr ne_10m_populated_places ne_10m_roads ne_50m_lakes ne_50m_rivers_lake_centerlines; do curl -sf -o $f.json $G/nvkelso/natural-earth-vector/master/geojson/$f.geojson; done
echo "Data is in tools/cache"
