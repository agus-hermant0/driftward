// The star chart: every site worth reaching, what a scan finds there, and
// the hidden Terminus Beacon. The chart is fixed by hand (not random) so the
// route is a designed decision: a short hop to the Relay, a long burn to the
// far sites, and a final run to the Beacon. The seed only dresses it.

export const SITE_KIND = {
  STATION: 'station',
  LAVA: 'lava',
  ICE: 'ice',
  DERELICT: 'derelict',
  ARTIFACT: 'artifact',
  OCEAN: 'ocean',
  DEBRIS: 'debris',
  MOON: 'moon',
  BEACON: 'beacon',
};

/**
 * A discovery is what a scan of a site reveals. `effect` is the key the
 * game rules switch on; `blurb` is the line the mission log prints.
 */
export function createChart() {
  const sites = [
    {
      id: 'halcyon', name: 'Halcyon Gate', kind: SITE_KIND.STATION,
      x: 280, y: 820, radius: 46,
      color: '#7fd4ff', glow: '#2f7fb8',
      secret: null, // home: refuels on dock, needs no scan
      note: 'Home station. Dock here to refuel.',
    },
    {
      id: 'emberfall', name: 'Emberfall', kind: SITE_KIND.LAVA,
      x: 640, y: 380, radius: 52,
      color: '#ff8a3d', glow: '#a33d12',
      secret: {
        effect: 'cache', title: 'Vent condensate cache',
        blurb: 'Emberfall hides a condensate cache in its cooling crust: +25 fuel.',
        fragment: true,
        fragmentBlurb: 'And lodged in the crust — a Star-Chart Fragment (1 of 3).',
      },
      note: 'A lava world, still cooling.',
    },
    {
      id: 'pale', name: 'The Pale', kind: SITE_KIND.ICE,
      x: 1080, y: 1180, radius: 58,
      color: '#cfe9ff', glow: '#5d8fc4',
      secret: {
        effect: 'icewells', title: 'Ice Wells',
        blurb: 'The Pale hides pressurised Ice Wells. Frozen worlds now refuel you: +40 a visit.',
      },
      note: 'An ice world, white to the horizon.',
    },
    {
      id: 'relay', name: 'Whisper Relay', kind: SITE_KIND.DERELICT,
      x: 1480, y: 480, radius: 34,
      color: '#b8a7ff', glow: '#5b4a9e',
      secret: {
        effect: 'relay', title: 'Whisper Relay',
        blurb: 'The old relay still whispers. Fragment sites are now marked on your chart.',
      },
      note: 'A derelict relay, older than the Gate.',
    },
    {
      id: 'choir', name: 'Choir Stone', kind: SITE_KIND.ARTIFACT,
      x: 1920, y: 1300, radius: 44,
      color: '#8ff0d4', glow: '#2a8f78',
      secret: {
        effect: 'choir', title: 'Choir Stone',
        blurb: 'The Stone sings one clear note — and every site’s contents are laid bare.',
        fragment: true,
        fragmentBlurb: 'Inside the song — a Star-Chart Fragment (2 of 3).',
      },
      note: 'A standing stone that hums.',
    },
    {
      id: 'fossil', name: 'Fossil Sea', kind: SITE_KIND.OCEAN,
      x: 820, y: 1420, radius: 56,
      color: '#6fb7ff', glow: '#2a5ea8',
      secret: {
        effect: 'time', title: 'Fossil Sea',
        blurb: 'A fossil sea, rich beyond hope. Mission Control extends your window: +90 seconds.',
      },
      note: 'A dead ocean, full of old bones.',
    },
    {
      id: 'sailwreck', name: 'Sail Wreck', kind: SITE_KIND.DEBRIS,
      x: 2100, y: 700, radius: 36,
      color: '#ffd27f', glow: '#a8792a',
      secret: {
        effect: 'sail', title: 'Solar Sail',
        blurb: 'A torn solar sail, still good. Rigged to the Kestrel, it halves your fuel burn.',
        fragment: true,
        fragmentBlurb: 'Folded in the sailcloth — a Star-Chart Fragment (3 of 3).',
      },
      note: 'Debris of a ship that flew too far.',
    },
    {
      id: 'hollow', name: 'Hollow Moon', kind: SITE_KIND.MOON,
      x: 1680, y: 1020, radius: 30,
      color: '#b9c2cc', glow: '#6d7683',
      secret: {
        effect: 'cache', title: 'Supply cache',
        blurb: 'A supply cache, left by an earlier survey: +15 fuel.',
      },
      note: 'A grey moon, hollow as its name.',
    },
  ];

  // The Terminus Beacon is hidden until all three fragments are found.
  const beacon = {
    id: 'terminus', name: 'Terminus Beacon', kind: SITE_KIND.BEACON,
    x: 2330, y: 240, radius: 40,
    color: '#ffe9a8', glow: '#c79a2e',
    secret: null,
    note: 'The way home. Dock here with all three fragments.',
    hidden: true,
  };

  return { sites, beacon };
}

/** Sites the player can see on the chart right now (beacon excluded while hidden). */
export function visibleSites(chart) {
  return chart.beacon.hidden ? chart.sites : [...chart.sites, chart.beacon];
}

/** How many sites have been scanned. */
export function chartedCount(chart) {
  return chart.sites.filter((s) => s.scanned).length;
}
