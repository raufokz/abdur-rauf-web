"use client";

import dynamic from "next/dynamic";

/** The game as its own file, for server pages that cannot load it lazily themselves. */
export const GameLoader = dynamic(() => import("./LeadGame").then((m) => m.LeadGame));
