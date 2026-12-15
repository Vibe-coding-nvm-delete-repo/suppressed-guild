import { BANDALAR } from './bandalar.js';
import { OLD_GLOOMLURKER } from './old-gloomlurker.js';
import { GHARALIS } from './gharalis.js';
import { KATHRIS } from './kathris.js';
import { ANCIENT_OF_DECAY } from './ancient-of-decay.js';
import { TIME_LOST_BATTALION } from './time-lost-battalion.js';
import { SYLVESTRIS } from './sylvestris.js';
import { ANARA } from './anara.js';
import { ELDER_MINDEREL } from './elder-minderel.js';
import { TRACKER_STILLWIND } from './tracker-stillwind.js';
import { COUNCIL_OF_THORNS } from './council-of-thorns.js';
import { NYTHUS } from './nythus.js';
import { THE_WILD_KING } from './the-wild-king.js';

export const BOSSES = [
  BANDALAR,
  OLD_GLOOMLURKER,
  GHARALIS,
  KATHRIS,
  ANCIENT_OF_DECAY,
  TIME_LOST_BATTALION,
  SYLVESTRIS,
  ANARA,
  ELDER_MINDEREL,
  TRACKER_STILLWIND,
  COUNCIL_OF_THORNS,
  NYTHUS,
  THE_WILD_KING,
];

export const BOSS_BY_ID = Object.fromEntries(BOSSES.map((b) => [b.id, b]));
export const PRIMARY_BOSS = BANDALAR;
