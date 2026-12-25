/* The children as living figures: skin (against the first boy's), boots, build, size of the head. All else is in their pictures. */
const k = (tone, shoe, wide, tall, big = 1.13) => ({ tone, shoe, wide, tall, big });
export const KIDS3 = {
  puffs: k([.52, .47, .45], [.86, .62, .95], .96, .95), jad: k([.72, .66, .62], [.98, .72, .2], .95, 1.03), coco1: k([.5, .44, .4], [.98, .98, .96], .93, 1), coco2: k([.62, .55, .5], [.95, .45, .15], 1.13, .96), coco3: k([.4, .35, .33], [.85, .16, .18], .9, 1.07),
  lemo2: k([.93, .92, .87], [.22, .22, .26], 1.02, 1.05), boy: k([1, 1, 1], [.86, .17, .19], 1, 1), lemo1: k([.95, .95, .9], [.97, .97, .95], .95, .99), lemo3: k([1.05, 1.07, 1.07], [.16, .5, .85], .9, .9), braids: k([1.02, 1.05, 1.03], [.95, .5, .14], .95, .97)
};
/* the teams whose five children are all here as figures */
export const THREE = new Set(['lemon', 'pomegranate']);
