export interface Holiday {
    date: string;
    localName: string;
    name: string;
    countryCode: string;
    fixed: boolean;
    global: boolean;
    countries: string[] | null;
    launchYear: number | null;
    types: string[];
}
export interface Country {
    countryCode: string;
    name: string;
}
export interface CacheEntry<T> {
    data: T;
    cachedAt: number;
}
//# sourceMappingURL=holiday.d.ts.map