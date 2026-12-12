"use client";

import { openSearch } from "./Search";

export const SearchButton = () => <button type="button" className="btn btn-ink" onClick={openSearch}>Search the site</button>;
