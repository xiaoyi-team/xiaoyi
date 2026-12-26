import type { AdminModule } from "./moduleContract";
import { candyModule } from "./modules/candy/adminModule";
import { homeAnnouncementModule } from "./modules/home-announcement/adminModule";
import { pitModule } from "./modules/pit/adminModule";
import { schoolVoteModule } from "./modules/school-vote/adminModule";
import { usersModule } from "./modules/users/adminModule";
import { wishBoxModule } from "./modules/wish-box/adminModule";

// Import each approved module's adminModule here and add it to this list.
export const moduleRegistry: readonly AdminModule[] = [
  wishBoxModule,
  homeAnnouncementModule,
  candyModule,
  pitModule,
  schoolVoteModule,
  usersModule,
];
