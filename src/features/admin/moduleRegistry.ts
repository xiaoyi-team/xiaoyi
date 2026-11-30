import type { AdminModule } from "./moduleContract";
import { homeAnnouncementModule } from "./modules/home-announcement/adminModule";
import { wishBoxModule } from "./modules/wish-box/adminModule";

// Import each approved module's adminModule here and add it to this list.
export const moduleRegistry: readonly AdminModule[] = [wishBoxModule, homeAnnouncementModule];
