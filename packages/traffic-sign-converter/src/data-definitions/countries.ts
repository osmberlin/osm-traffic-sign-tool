/** Does not import the catalogues, so a client can list the countries and load only the one it needs. */
export const countries = ['DE', 'BE', 'AT', 'CA', 'PL', 'FR', 'AU', 'BR', 'IT'] as const

export type CountryPrefixType = (typeof countries)[number]
