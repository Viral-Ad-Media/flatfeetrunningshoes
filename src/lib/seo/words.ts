/**
 * Word lists for the title readability tests. Rank Math ships much longer lists;
 * these cover the words that come up in shoe, insole and foot-health headlines.
 */

export const POWER_WORDS = new Set(
  `absolute amazing authentic best better bold brilliant budget certified cheap complete comfortable confident crucial
  definitive easy effective effortless elite epic essential exclusive expert extra fail-proof fast fearless foolproof
  free fundamental genius guaranteed handy healthy helpful honest hurry ideal important improve incredible insider
  instant introducing key last latest lifetime limited little-known love magic master mistake mistakes must natural
  naturally new painless perfect pleasant popular powerful practical premium priceless pro professional proven quick
  quickly rare ready reliable remarkable revealed safe science-backed secret secrets shocking simple simply smart
  smarter solid stop strong stunning success successful surprising tested tips top trusted truth ultimate unbelievable
  unexpected unique unlock urgent useful valuable vital warning weird winning wonderful worst`
    .split(/\s+/)
    .filter(Boolean),
);

export const POSITIVE_WORDS = new Set(
  `best better comfort comfortable easy effective ease eases enjoy expert free gentle good great happy healthy help
  helps helpful ideal improve improves love natural perfect pleasant powerful proven quick recover recovery relief
  relieve reliable right safe simple smart strong success support supportive top trusted ultimate win winning`
    .split(/\s+/)
    .filter(Boolean),
);

export const NEGATIVE_WORDS = new Set(
  `ache aches avoid bad danger dangerous fail fear hurt hurts injury injuries mistake mistakes never pain painful
  problem problems risk risky sore stop struggle suffer warning worst wrong`
    .split(/\s+/)
    .filter(Boolean),
);

export const STOP_WORDS = new Set(
  "a an and are as at be by for from how in is it of on or the to vs what when which who why with your you".split(" "),
);
