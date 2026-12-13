import { importTokens, themeStyle } from '../src/theme-config';

// Create editable local components. Never replace existing collections or frames.
export async function createKit(api, tokens) {
  const theme = importTokens(tokens);
  const family = { system:'Inter', serif:'Noto Serif', mono:'Roboto Mono' }[theme.font];
  const fontName = { family, style:'Regular' };
  try { await api.loadFontAsync(fontName); }
  catch { fontName.family = 'Inter'; await api.loadFontAsync(fontName); }
  const center = api.viewport.center;
  const color = hex => {
    const [r,g,b] = hex.slice(1).match(/../g).map(x => parseInt(x,16)/255);
    return { r,g,b };
  };
  const paint = hex => [{ type:'SOLID',color:color(hex) }];
  const textColor = themeStyle(theme)['--rw-action-ink'] === '#fff' ? '#ffffff' : '#000000';
  const components = [];
  let y = center.y;
  for (const [name,text,fill,ink,height] of [
    ['Button / Primary','Continue',theme.brand,textColor,44],
    ['Button / Outline','Cancel','#fffdf9','#191816',44],
    ['Input','Search models','#e7e1d3','#191816',44],
    ['Badge','Online','#136244','#ffffff',32],
    ['Card','Model directory','#faf7f0','#191816',96],
  ]) {
    const component = api.createComponent();
    component.name = 'Wild UI / '+name;
    component.resize(240,height);
    component.x = center.x-120;
    component.y = y;
    component.cornerRadius = theme.radius;
    component.fills = paint(fill);
    component.strokes = paint('#191816');
    component.effects = theme.shadow ? [{ type:'DROP_SHADOW', blendMode:'NORMAL', visible:true,
      color:{ ...color('#191816'), a:1 }, offset:{x:theme.shadow,y:theme.shadow},radius:0 }] : [];
    const label = api.createText();
    label.fontName = fontName;
    label.characters = text;
    label.fontSize = 14;
    label.fills = paint(ink);
    component.appendChild(label);
    label.x = 16;
    label.y = (height-label.height)/2;
    components.push(component);
    y += height+18;
  }
  api.viewport.scrollAndZoomIntoView(components);
  return components;
}
