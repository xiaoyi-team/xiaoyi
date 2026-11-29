import type { AdminModule } from "./moduleContract";
import { candyModule } from "./modules/candy/adminModule";
import { pitModule } from "./modules/pit/adminModule";
import { schoolVoteModule } from "./modules/school-vote/adminModule";

// Import each approved module's adminModule here and add it to this list.
export const moduleRegistry: readonly AdminModule[] = [candyModule, pitModule, schoolVoteModule];
