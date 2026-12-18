// Colour and shape sets for the form preview. These are my own approximations of the
// EnterpriseOne web client styles, not Oracle's assets.
export const THEMES = {
  modern: {
    name: '9.2 modern',
    font: 'Arial, Helvetica, sans-serif', flat: true, tbH: 30, titleH: 30, shellBar: '#1f4e79',
    body: '#f4f5f6', frame: '#c5ced6', frameR: 0, tbBg: '#ffffff', tbLine: '#dfe3e6',
    title: 'plain', titleBg: '#ffffff', titleFg: '#222222', titleSub: '#6b7782', titleLine: '#dfe3e6',
    ink: '#222222', muted: '#222222', fieldBorder: '#9aa3ab', fieldR: 1, fieldBg: '#ffffff', roBg: '#eef0f2',
    group: '#cfd5da', groupFg: '#222222', hdrBg: '#f0f1f3', hdrFg: '#222222', hdrLine: '#d3d8dc', hdrAccent: null,
    gridBorder: '#c9ced3', rowLine: '#e3e6e9', alt: '#fafafa', qbeBg: '#f6f7f8', selCol: '#d6e8f5', footBg: '#f0f1f3',
    btnBg: '#ffffff', btnLine: '#8fa0ae', btnR: 2, btnFg: '#222222', primary: '#1f6fb2', primaryFg: '#ffffff',
    menuBg: '#f1f4f6', menuLine: '#d0d8de', panelHdr: '#eef2f5', mono: false, ico: null, req: '#c62828', check: '#1f6fb2', accentBar: null, card: true,
  },
  redwood: {
    name: 'Redwood',
    body: '#fbf9f8', frame: '#d4cfca', frameR: 12, tbBg: '#fbf9f8', tbLine: '#e4dfdb',
    title: 'plain', titleBg: '#fbf9f8', titleFg: '#161513', titleSub: '#6b6560', titleLine: '#e4dfdb',
    ink: '#161513', muted: '#6b6560', fieldBorder: '#9e9892', fieldR: 6, fieldBg: '#ffffff', roBg: '#f2efec',
    group: '#d8d3ce', groupFg: '#161513', hdrBg: '#f2efec', hdrFg: '#161513', hdrLine: '#e4dfdb', hdrAccent: '#c74634',
    gridBorder: '#d4cfca', rowLine: '#ebe7e3', alt: '#fbf9f8', qbeBg: '#fbf9f8', selCol: '#f4d9d3', footBg: '#f2efec',
    btnBg: '#ffffff', btnLine: '#9e9892', btnR: 16, btnFg: '#161513', primary: '#c74634', primaryFg: '#ffffff',
    menuBg: '#f2efec', menuLine: '#d8d3ce', panelHdr: '#f2efec', mono: true, ico: '#312d2a', req: '#c74634', check: '#2c6f4f', accentBar: '#c74634',
  },
  classic: {
    name: 'Classic',
    body: '#ffffff', frame: '#8fa3b5', frameR: 0, tbBg: '#eef2f6', tbLine: '#b7c4d0',
    title: 'plain', titleBg: '#ffffff', titleFg: '#25405b', titleSub: '#7a8b9a', titleLine: '#d3dce5',
    ink: '#33475b', muted: '#546e7a', fieldBorder: '#8da2b5', fieldR: 2, fieldBg: '#ffffff', roBg: '#eceff1',
    group: '#b8c6d3', groupFg: '#25405b', hdrBg: '#dce6ef', hdrFg: '#25405b', hdrLine: '#b4c3d1', hdrAccent: null,
    gridBorder: '#9fb0c0', rowLine: '#dbe4ec', alt: '#f4f8fb', qbeBg: '#f3f7fa', selCol: '#b8dcd7', footBg: '#eef2f6',
    btnBg: '#eef2f6', btnLine: '#8da2b5', btnR: 3, btnFg: '#33475b', primary: null, primaryFg: '#ffffff',
    menuBg: '#e4ebf2', menuLine: '#c3d0dc', panelHdr: '#dce6ef', mono: false, ico: null, req: '#c62828', check: '#2e7d32', accentBar: null,
  },
};
export const THEME_LIST = Object.entries(THEMES).map(([id, t]) => [id, t.name]);
