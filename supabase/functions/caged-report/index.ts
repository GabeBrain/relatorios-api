// Authentication is performed by handler.ts BEFORE any server-credential integration:
// it calls the fixed Geobrain monitored-cities endpoint with the caller Bearer,
// rejects upstream401/403, validates pagination origin/path and required city permissions.
// verify_jwt=false preserves the external Geobrain token contract; it is not anonymous access.
import { createCagedReportHandler } from './handler.ts';
Deno.serve(createCagedReportHandler({env:key=>Deno.env.get(key)}));
