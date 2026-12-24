import { loadCatalogue } from '@app/src/features/catalogue/catalogue'
import { countries } from '@osm-traffic-signs/converter'

// In the app the route `/$lang` does this
await Promise.all(countries.map(loadCatalogue))
