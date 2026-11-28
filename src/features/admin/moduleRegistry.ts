import type { AdminModule } from "./moduleContract";
import { homeAnnouncementModule } from "./modules/home-announcement/adminModule";

// Import each approved module's adminModule here and add it to this list.
export const moduleRegistry: readonly AdminModule[] = [homeAnnouncementModule];
