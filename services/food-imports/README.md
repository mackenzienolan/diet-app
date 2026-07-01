# Food imports

MVP food-data pipeline for USDA FoodData Central and Open Food Facts.

## Sources

### USDA FoodData Central

- **License**: Public domain (U.S. government work). See [FoodData Central terms](https://fdc.nal.usda.gov/terms-and-conditions.html).
- **Import assumptions**: Development uses small checked-in fixtures only. Production bulk import must respect USDA attribution and not imply USDA endorsement.
- **Attribution**: Display “Data from USDA FoodData Central” in app settings or source help text where USDA foods appear.
- **Redistribution**: Do not strip source metadata or present USDA rows as user-verified facts.

### Open Food Facts

- **License**: Open Database License (ODbL). Product data is crowdsourced and may be incomplete or stale.
- **Import/API assumptions**: On-demand barcode lookup uses the public JSON API (`world.openfoodfacts.org/api/v2/product/{barcode}.json`). Bulk import is deferred; successful lookups are cached locally.
- **Attribution**: Display “Data from Open Food Facts contributors” with link to the product page when available.
- **Redistribution**: Preserve product URL and barcode; do not merge OFF rows into USDA trust tier.

## Attribution in app

Required user-facing attribution (settings → About → Food data):

> Nutrition data may come from USDA FoodData Central (public domain) and Open Food Facts (ODbL). Crowdsourced barcode data is community-maintained and may be incomplete.

## Commands

```bash
# Import USDA fixture (from repo root)
bun run --filter @diet-app/service-food-imports import:usda

# Requires DATABASE_URL
DATABASE_URL=postgresql://... bun run --filter @diet-app/service-food-imports import:usda
```

## Development fixtures

- `fixtures/usda-sample.json` — small FDC-style records for tests and local import.
- `fixtures/off-product-sample.json` — sample OFF product JSON for barcode lookup tests.

Do not commit large production datasets or restricted third-party exports.
