// Animated tower art. assets/anim/<tower>.webp: one row per direction (S SW W NW N NE E SE), one column per frame.
// fw, fh = frame size; the foot of the tower is at (fw/2, ay); bw = width of its base in pixels;
// h and muzzle = height of the tower and of the point it shoots from, as multiples of the base width
const SPRITES={
 'frost/2_icicle_thrower':{fw:358,fh:259,ay:247,bw:176,dirs:8,frames:4,h:1.11,muzzle:0.73},
 'frost/4_frost_wyrm_spire':{fw:308,fh:315,ay:305,bw:176,dirs:8,frames:4,h:1.64,muzzle:1.08},
 'siege/6_doom_mortar':{fw:228,fh:238,ay:235,bw:176,dirs:8,frames:4,h:1.14,muzzle:1.01},
 'siege/4_harpoon_launcher':{fw:324,fh:324,ay:321,bw:176,dirs:8,frames:4,h:1.53,muzzle:1.13},
 'siege/3_war_catapult':{fw:216,fh:296,ay:293,bw:176,dirs:8,frames:4,h:1.42,muzzle:1.2},
 'peasant/2_archer_post':{fw:330,fh:312,ay:298,bw:176,dirs:8,frames:4,h:1.57,muzzle:1.16},
 'peasant/6_royal_ballista':{fw:210,fh:242,ay:233,bw:176,dirs:8,frames:1,h:1.25,muzzle:1.13},
 'peasant/4_hunters_net_crossbow':{fw:240,fh:324,ay:313,bw:176,dirs:8,frames:1,h:1.52,muzzle:1.3},
 'peasant/3_pitchfork_launcher':{fw:220,fh:307,ay:299,bw:176,dirs:8,frames:1,h:1.51,muzzle:1.33},
 'frost/6_lich_throne':{fw:210,fh:296,ay:288,bw:176,dirs:1,frames:4,h:1.45,muzzle:1.28},
 'frost/5_freezing_obelisk':{fw:226,fh:296,ay:285,bw:176,dirs:1,frames:4,h:1.42,muzzle:1.22},
 'frost/3_frost_nova':{fw:216,fh:276,ay:269,bw:176,dirs:1,frames:4,h:1.37,muzzle:1.15},
 'crystal/6_tempest_heart':{fw:214,fh:303,ay:293,bw:176,dirs:1,frames:4,h:1.37,muzzle:0.99},
 'crystal/5_shatter_prism':{fw:224,fh:348,ay:341,bw:176,dirs:1,frames:4,h:1.64,muzzle:1.31},
 'crystal/4_sky_lance':{fw:216,fh:462,ay:450,bw:176,dirs:1,frames:4,h:2.47,muzzle:2.13},
 'crystal/3_storm_crystal':{fw:212,fh:343,ay:334,bw:176,dirs:1,frames:4,h:1.57,muzzle:1.22}
};
