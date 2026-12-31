import { z } from "zod";

// Vor dem ersten Schema die Function-Probe unter der Browser-CSP vermeiden.
if (typeof window !== "undefined") z.config({ jitless: true });

export { z };
