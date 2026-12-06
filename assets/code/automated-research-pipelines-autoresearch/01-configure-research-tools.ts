// run
import { getAllResearchToolNames, createResearchTools } from '@juspay/neurolink/autoresearch';
import type { ResearchToolsDeps } from '@juspay/neurolink';

const names = getAllResearchToolNames();
console.log("Research tools available:", names.length > 0);

export function configureTools(deps: ResearchToolsDeps) {
  return createResearchTools(deps);
}
